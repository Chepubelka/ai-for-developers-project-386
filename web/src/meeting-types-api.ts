import {
  createAdminMeetingType,
  listAdminMeetingTypes,
  listGuestMeetingTypes as listGuestMeetingTypesRequest,
} from "./client";
import { createClient } from "./client/client";
import type { CreateMeetingTypeRequest, ErrorResponse, MeetingTypeResponse } from "./client";

const meetingTypeClient = createClient({
  baseUrl: typeof window === "undefined" ? "http://127.0.0.1:8080" : window.location.origin,
});

export async function listMeetingTypes(): Promise<MeetingTypeResponse[]> {
  const result = await listAdminMeetingTypes({ client: meetingTypeClient, throwOnError: true });
  return result.data;
}

export async function listGuestMeetingTypes(): Promise<MeetingTypeResponse[]> {
  const result = await listGuestMeetingTypesRequest({
    client: meetingTypeClient,
    throwOnError: true,
  });
  return result.data;
}

export async function createMeetingType(
  meetingType: CreateMeetingTypeRequest,
): Promise<MeetingTypeResponse> {
  try {
    const result = await createAdminMeetingType({
      body: meetingType,
      client: meetingTypeClient,
      throwOnError: true,
    });
    return result.data as MeetingTypeResponse;
  } catch (error) {
    throw error as ErrorResponse;
  }
}
