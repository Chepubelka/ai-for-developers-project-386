import { getAvailability as getAvailabilityRequest } from "./client";
import { createClient } from "./client/client";
import type { AvailabilityResponse, ErrorResponse } from "./client";

const availabilityClient = createClient({
  baseUrl: typeof window === "undefined" ? "http://127.0.0.1:8080" : window.location.origin,
});

export async function getAvailability(meetingTypeId: string): Promise<AvailabilityResponse> {
  try {
    const result = await getAvailabilityRequest({
      query: { meetingTypeId },
      client: availabilityClient,
      throwOnError: true,
    });
    return result.data;
  } catch (error) {
    throw error as ErrorResponse;
  }
}
