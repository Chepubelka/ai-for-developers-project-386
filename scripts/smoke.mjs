import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { readFile } from "node:fs/promises";
import net from "node:net";
import { fileURLToPath } from "node:url";
import { dirname, resolve } from "node:path";
import { parse } from "yaml";

const projectRoot = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const backendDirectory = resolve(projectRoot, "backend");
const probeServer = net.createServer();

function assertMatchesSchema(value, schema, document, path = "$") {
  if (schema.$ref) {
    const schemaName = schema.$ref.split("/").at(-1);
    const referencedSchema = document.components?.schemas?.[schemaName];
    assert.ok(referencedSchema, `Unresolved schema reference: ${schema.$ref}`);
    assertMatchesSchema(value, referencedSchema, document, path);
    return;
  }

  if (schema.type === "object") {
    assert.equal(typeof value, "object", `${path} must be an object`);
    assert.ok(value !== null && !Array.isArray(value), `${path} must be an object`);

    for (const requiredProperty of schema.required ?? []) {
      assert.ok(
        Object.hasOwn(value, requiredProperty),
        `${path}.${requiredProperty} is required by OpenAPI`,
      );
    }

    for (const [propertyName, propertySchema] of Object.entries(schema.properties ?? {})) {
      if (Object.hasOwn(value, propertyName)) {
        assertMatchesSchema(
          value[propertyName],
          propertySchema,
          document,
          `${path}.${propertyName}`,
        );
      }
    }

    if (schema.additionalProperties === false) {
      for (const propertyName of Object.keys(value)) {
        assert.ok(
          Object.hasOwn(schema.properties ?? {}, propertyName),
          `${path}.${propertyName} is not allowed by OpenAPI`,
        );
      }
    }
  } else if (schema.type === "string") {
    assert.equal(typeof value, "string", `${path} must be a string`);
  } else if (schema.type === "integer") {
    assert.ok(Number.isInteger(value), `${path} must be an integer`);
  } else if (schema.type === "number") {
    assert.equal(typeof value, "number", `${path} must be a number`);
  } else if (schema.type === "boolean") {
    assert.equal(typeof value, "boolean", `${path} must be a boolean`);
  } else if (schema.type === "array") {
    assert.ok(Array.isArray(value), `${path} must be an array`);
    if (schema.items) {
      value.forEach((item, index) =>
        assertMatchesSchema(item, schema.items, document, `${path}[${index}]`),
      );
    }
  }

  if (schema.enum) {
    assert.ok(schema.enum.includes(value), `${path} is not an allowed enum value`);
  }
}

const openApiDocument = parse(
  await readFile(resolve(projectRoot, "contract/openapi/openapi.yaml"), "utf8"),
);
const healthOperation = openApiDocument.paths?.["/health"]?.get;
assert.ok(healthOperation, "OpenAPI contract must define GET /health");
const [successStatus, successResponse] =
  Object.entries(healthOperation.responses).find(
    ([status]) => Number(status) >= 200 && Number(status) < 300,
  ) ?? [];
assert.ok(successStatus && successResponse, "GET /health must define a success response");
const [jsonContentType, jsonContent] =
  Object.entries(successResponse.content ?? {}).find(
    ([contentType]) => contentType === "application/json" || contentType.endsWith("+json"),
  ) ?? [];
assert.ok(jsonContentType && jsonContent, "GET /health must return JSON");

await new Promise((resolveListen, rejectListen) => {
  probeServer.once("error", rejectListen);
  probeServer.listen(0, "127.0.0.1", resolveListen);
});

const address = probeServer.address();
if (!address || typeof address === "string") {
  throw new Error("Could not allocate a port for the API smoke test");
}
await new Promise((resolveClose, rejectClose) => {
  probeServer.close((error) => (error ? rejectClose(error) : resolveClose()));
});

const server = spawn("go", ["run", "./cmd/api"], {
  cwd: backendDirectory,
  detached: process.platform !== "win32",
  env: { ...process.env, API_ADDR: `127.0.0.1:${address.port}` },
  stdio: ["ignore", "pipe", "pipe"],
});

let serverOutput = "";
server.stdout.setEncoding("utf8").on("data", (chunk) => {
  serverOutput += chunk;
});
server.stderr.setEncoding("utf8").on("data", (chunk) => {
  serverOutput += chunk;
});

const delay = (milliseconds) =>
  new Promise((resolveDelay) => setTimeout(resolveDelay, milliseconds));

try {
  let response;
  for (let attempt = 0; attempt < 80; attempt += 1) {
    if (server.exitCode !== null) {
      throw new Error(`API process exited with code ${server.exitCode}`);
    }

    try {
      response = await fetch(`http://127.0.0.1:${address.port}/health`, {
        signal: AbortSignal.timeout(1000),
      });
      break;
    } catch {
      await delay(250);
    }
  }

  assert.ok(response, "API did not start in time");
  assert.equal(response.status, Number(successStatus));
  assert.equal(response.headers.get("content-type")?.split(";")[0], jsonContentType);
  assertMatchesSchema(await response.json(), jsonContent.schema, openApiDocument);

  console.log("API smoke test passed: GET /health conforms to generated OpenAPI.");
} catch (error) {
  if (serverOutput) {
    process.stderr.write(serverOutput);
  }
  throw error;
} finally {
  if (server.pid && server.exitCode === null) {
    try {
      if (process.platform !== "win32") {
        process.kill(-server.pid, "SIGTERM");
      } else {
        server.kill("SIGTERM");
      }
    } catch {
      // The process may already have exited.
    }

    await Promise.race([once(server, "exit"), delay(1000)]);

    if (server.exitCode === null && process.platform !== "win32") {
      try {
        process.kill(-server.pid, "SIGKILL");
      } catch {
        // The process group may already have exited.
      }
    }
  }
}
