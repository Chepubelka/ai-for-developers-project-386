import "@typespec/http";
import "@typespec/openapi";

using Http;
using OpenAPI;

@service(#{ title: "Call Booking API" })
@server("http://127.0.0.1:8080", "Local development server")
namespace CallBooking;

model HealthResponse {
  status: "ok";
}

@route("/health")
@get
@summary("Check that the API is ready.")
@operationId("getHealth")
op getHealth(): HealthResponse;
