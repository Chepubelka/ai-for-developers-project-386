import { createGuestBooking as createGuestBookingRequest, listAdminBookings } from "./client";
import { createClient } from "./client/client";
import type { BookingErrorResponse, BookingResponse, CreateBookingRequest } from "./client";

const bookingClient = createClient({
  baseUrl: typeof window === "undefined" ? "http://127.0.0.1:8080" : window.location.origin,
});

export async function createBooking(request: CreateBookingRequest): Promise<BookingResponse> {
  try {
    const result = await createGuestBookingRequest({
      body: request,
      client: bookingClient,
      throwOnError: true,
    });
    return result.data as BookingResponse;
  } catch (error) {
    throw error as BookingErrorResponse;
  }
}

export async function listUpcomingBookings(): Promise<BookingResponse[]> {
  const result = await listAdminBookings({
    client: bookingClient,
    throwOnError: true,
  });
  return result.data;
}
