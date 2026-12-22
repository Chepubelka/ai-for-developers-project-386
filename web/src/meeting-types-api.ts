import {
  createAdminMeetingType,
  listAdminMeetingTypes,
  listGuestMeetingTypes as listGuestMeetingTypesRequest,
} from "./client";
import type { CreateMeetingTypeRequest, ErrorResponse, MeetingTypeResponse } from "./client";
import { apiClient } from "./api-client";

export async function listMeetingTypes(): Promise<MeetingTypeResponse[]> {
  const result = await listAdminMeetingTypes({ client: apiClient, throwOnError: true });
  return result.data;
}

export async function listGuestMeetingTypes(): Promise<MeetingTypeResponse[]> {
  const result = await listGuestMeetingTypesRequest({
    client: apiClient,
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
      client: apiClient,
      throwOnError: true,
    });
    return result.data as MeetingTypeResponse;
  } catch (error) {
    throw error as ErrorResponse;
  }
}
