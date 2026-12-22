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

model CreateMeetingTypeRequest {
  @minLength(1)
  @maxLength(64)
  @pattern("^[a-z0-9]+(?:-[a-z0-9]+)*$")
  id: string;

  @minLength(1)
  @maxLength(100)
  name: string;

  @maxLength(500)
  description?: string;

  @minValue(15)
  @maxValue(480)
  durationMinutes: int32;
}

model MeetingTypeResponse {
  id: string;
  name: string;
  description: string;
  durationMinutes: int32;
}

model MeetingTypeFieldErrors {
  id?: string;
  name?: string;
  description?: string;
  durationMinutes?: string;
}

model ErrorResponse {
  message: string;
  fields?: MeetingTypeFieldErrors;
}

model AvailabilitySlot {
  @format("date-time")
  startsAt: string;

  @format("date-time")
  endsAt: string;
}

model AvailabilityDate {
  @format("date")
  date: string;

  slots: AvailabilitySlot[];
}

model AvailabilityResponse {
  timeZone: string;
  dates: AvailabilityDate[];
}

@route("/health")
@get
@summary("Check that the API is ready.")
@operationId("getHealth")
op getHealth(): HealthResponse;

@route("/api/admin/meeting-types")
@get
@summary("List meeting types for the calendar owner.")
@operationId("listAdminMeetingTypes")
op listAdminMeetingTypes():
  | {
      @statusCode statusCode: 200;
      @body body: MeetingTypeResponse[];
    }
  | {
      @statusCode statusCode: 500;
      @body body: ErrorResponse;
    };

@route("/api/availability")
@get
@summary("List available meeting slots for a guest.")
@operationId("getAvailability")
op getAvailability(
  @query meetingTypeId: string,
):
  | {
      @statusCode statusCode: 200;
      @body body: AvailabilityResponse;
    }
  | {
      @statusCode statusCode: 400;
      @body body: ErrorResponse;
    }
  | {
      @statusCode statusCode: 404;
      @body body: ErrorResponse;
    }
  | {
      @statusCode statusCode: 500;
      @body body: ErrorResponse;
    };

@route("/api/meeting-types")
@get
@summary("List meeting types available to guests.")
@operationId("listGuestMeetingTypes")
op listGuestMeetingTypes():
  | {
      @statusCode statusCode: 200;
      @body body: MeetingTypeResponse[];
    }
  | {
      @statusCode statusCode: 500;
      @body body: ErrorResponse;
    };

@route("/api/admin/meeting-types")
@post
@summary("Create a meeting type for the calendar owner.")
@operationId("createAdminMeetingType")
op createAdminMeetingType(@body body: CreateMeetingTypeRequest):
  | {
      @statusCode statusCode: 201;
      @body body: MeetingTypeResponse;
    }
  | {
      @statusCode statusCode: 400;
      @body body: ErrorResponse;
    }
  | {
      @statusCode statusCode: 409;
      @body body: ErrorResponse;
    }
  | {
      @statusCode statusCode: 500;
      @body body: ErrorResponse;
    };
