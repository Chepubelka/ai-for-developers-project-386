package httpapi

import (
	"context"
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"testing"
	"time"

	availabilityapplication "github.com/Chepubelka/ai-for-developers-project-386/backend/internal/availability/application"
	availabilitydomain "github.com/Chepubelka/ai-for-developers-project-386/backend/internal/availability/domain"
	meetingtypememory "github.com/Chepubelka/ai-for-developers-project-386/backend/internal/meetingtype/adapters/memory"
	meetingtypeapplication "github.com/Chepubelka/ai-for-developers-project-386/backend/internal/meetingtype/application"
)

type bookingReaderStub struct {
	bookings []availabilitydomain.BookingInterval
}

func (s bookingReaderStub) List(context.Context) ([]availabilitydomain.BookingInterval, error) {
	return s.bookings, nil
}

func newAvailabilityHandler(t *testing.T, duration int, bookings []availabilitydomain.BookingInterval) http.Handler {
	t.Helper()

	meetingTypeService := meetingtypeapplication.NewService(meetingtypememory.NewMeetingTypeRepository())
	if _, err := meetingTypeService.Create(context.Background(), "intro-call", "Intro call", "", duration); err != nil {
		t.Fatalf("create meeting type: %v", err)
	}

	service, err := availabilityapplication.NewService(
		meetingTypeService,
		bookingReaderStub{bookings: bookings},
		func() time.Time { return time.Date(2026, time.December, 22, 12, 0, 0, 0, time.UTC) },
	)
	if err != nil {
		t.Fatalf("create availability service: %v", err)
	}
	return NewAvailabilityHandler(service)
}

func TestGuestCanBrowseAvailabilityAcrossTheNextFourteenCalendarDates(t *testing.T) {
	t.Parallel()

	handler := newAvailabilityHandler(t, 45, []availabilitydomain.BookingInterval{
		{
			StartsAt: time.Date(2026, time.December, 23, 10, 0, 0, 0, time.FixedZone("MSK", 3*60*60)),
			EndsAt:   time.Date(2026, time.December, 23, 11, 0, 0, 0, time.FixedZone("MSK", 3*60*60)),
		},
	})
	response := httptest.NewRecorder()

	handler.ServeHTTP(response, httptest.NewRequest(http.MethodGet, "/api/availability?meetingTypeId=intro-call", nil))

	if response.Code != http.StatusOK {
		t.Fatalf("status = %d, want %d; body = %s", response.Code, http.StatusOK, response.Body)
	}

	var body struct {
		TimeZone string `json:"timeZone"`
		Dates    []struct {
			Date  string `json:"date"`
			Slots []struct {
				StartsAt time.Time `json:"startsAt"`
				EndsAt   time.Time `json:"endsAt"`
			} `json:"slots"`
		} `json:"dates"`
	}
	if err := json.NewDecoder(response.Body).Decode(&body); err != nil {
		t.Fatalf("decode availability: %v", err)
	}
	if body.TimeZone != "Europe/Moscow" {
		t.Errorf("timeZone = %q, want Europe/Moscow", body.TimeZone)
	}
	if len(body.Dates) != 14 || body.Dates[0].Date != "2026-12-23" || body.Dates[13].Date != "2027-01-05" {
		t.Fatalf("date window = %v dates, want 2026-12-23 through 2027-01-05 inclusive", len(body.Dates))
	}

	wednesday := body.Dates[0]
	if len(wednesday.Slots) != 12 {
		t.Fatalf("Wednesday has %d slots, want 12 after excluding overlaps", len(wednesday.Slots))
	}
	if got := wednesday.Slots[0].StartsAt.Format("15:04"); got != "09:00" {
		t.Errorf("first slot starts at %s, want 09:00", got)
	}
	if got := wednesday.Slots[0].StartsAt.Format("-07:00"); got != "+03:00" {
		t.Errorf("first slot offset = %s, want +03:00", got)
	}
	for _, slot := range wednesday.Slots {
		if slot.StartsAt.Format("15:04") == "09:30" ||
			slot.StartsAt.Format("15:04") == "10:00" ||
			slot.StartsAt.Format("15:04") == "10:30" {
			t.Errorf("slot %s overlaps the existing booking", slot.StartsAt)
		}
	}
	if got := wednesday.Slots[1].StartsAt.Format("15:04"); got != "11:00" {
		t.Errorf("slot after booking ends at 11:00, got %s", got)
	}
	lastSlot := wednesday.Slots[len(wednesday.Slots)-1]
	if lastSlot.StartsAt.Format("15:04") != "16:00" || lastSlot.EndsAt.Format("15:04") != "16:45" {
		t.Errorf("last 45-minute slot = %s–%s, want 16:00–16:45", lastSlot.StartsAt, lastSlot.EndsAt)
	}
	if body.Dates[4].Date != "2026-12-27" || len(body.Dates[4].Slots) != 0 {
		t.Errorf("Sunday availability = %+v, want no slots", body.Dates[4])
	}
}

func TestGuestAvailabilityAllowsMeetingToEndExactlyAtSeventeen(t *testing.T) {
	t.Parallel()

	handler := newAvailabilityHandler(t, 480, nil)
	response := httptest.NewRecorder()

	handler.ServeHTTP(response, httptest.NewRequest(http.MethodGet, "/api/availability?meetingTypeId=intro-call", nil))

	if response.Code != http.StatusOK {
		t.Fatalf("status = %d, want %d; body = %s", response.Code, http.StatusOK, response.Body)
	}
	var body struct {
		Dates []struct {
			Slots []struct {
				StartsAt time.Time `json:"startsAt"`
				EndsAt   time.Time `json:"endsAt"`
			} `json:"slots"`
		} `json:"dates"`
	}
	if err := json.NewDecoder(response.Body).Decode(&body); err != nil {
		t.Fatalf("decode availability: %v", err)
	}
	if len(body.Dates[0].Slots) != 1 {
		t.Fatalf("09:00–17:00 meeting has %d slots, want one", len(body.Dates[0].Slots))
	}
	slot := body.Dates[0].Slots[0]
	if slot.StartsAt.Format("15:04") != "09:00" || slot.EndsAt.Format("15:04") != "17:00" {
		t.Errorf("slot = %s–%s, want 09:00–17:00", slot.StartsAt, slot.EndsAt)
	}
}

func TestGuestAvailabilityRejectsMissingAndUnknownMeetingType(t *testing.T) {
	t.Parallel()

	handler := newAvailabilityHandler(t, 30, nil)
	for _, test := range []struct {
		name       string
		url        string
		wantStatus int
	}{
		{name: "missing meeting type", url: "/api/availability", wantStatus: http.StatusBadRequest},
		{name: "unknown meeting type", url: "/api/availability?meetingTypeId=unknown", wantStatus: http.StatusNotFound},
	} {
		t.Run(test.name, func(t *testing.T) {
			response := httptest.NewRecorder()
			handler.ServeHTTP(response, httptest.NewRequest(http.MethodGet, test.url, nil))
			if response.Code != test.wantStatus {
				t.Errorf("status = %d, want %d; body = %s", response.Code, test.wantStatus, response.Body)
			}
		})
	}
}
