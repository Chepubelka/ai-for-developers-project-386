package application

import (
	"context"
	"testing"
	"time"

	bookingmemory "github.com/Chepubelka/ai-for-developers-project-386/backend/internal/booking/adapters/memory"
	bookingdomain "github.com/Chepubelka/ai-for-developers-project-386/backend/internal/booking/domain"
)

func TestListUpcomingBookingsIncludesInProgressAndSortsByStart(t *testing.T) {
	now := time.Date(2026, time.December, 22, 12, 0, 0, 0, time.UTC)
	store := bookingmemory.NewBookingRepository()
	bookings := []bookingdomain.Booking{
		{
			MeetingTypeName: "Завершённый",
			StartsAt:        now.Add(-4 * time.Hour),
			EndsAt:          now.Add(-3 * time.Hour),
		},
		{
			MeetingTypeName: "В процессе",
			StartsAt:        now.Add(-time.Hour),
			EndsAt:          now.Add(time.Hour),
		},
		{
			MeetingTypeName: "Будущая",
			StartsAt:        now.Add(2 * time.Hour),
			EndsAt:          now.Add(3 * time.Hour),
		},
	}
	for _, booking := range bookings {
		if err := store.CreateIfAvailable(context.Background(), booking); err != nil {
			t.Fatalf("seed booking %q: %v", booking.MeetingTypeName, err)
		}
	}

	service := NewService(nil, nil, store)
	result, err := service.ListUpcomingBookings(context.Background(), now)
	if err != nil {
		t.Fatalf("list upcoming bookings: %v", err)
	}
	if len(result) != 2 {
		t.Fatalf("got %d bookings, want in-progress and future only; result = %+v", len(result), result)
	}
	if result[0].MeetingTypeName != "В процессе" || result[1].MeetingTypeName != "Будущая" {
		t.Errorf("booking order = %q, %q; want in-progress then future", result[0].MeetingTypeName, result[1].MeetingTypeName)
	}

	equalEndStore := bookingmemory.NewBookingRepository()
	if err := equalEndStore.CreateIfAvailable(context.Background(), bookingdomain.Booking{
		MeetingTypeName: "Окончание сейчас",
		StartsAt:        now.Add(-time.Hour),
		EndsAt:          now,
	}); err != nil {
		t.Fatalf("seed booking ending now: %v", err)
	}
	equalEndService := NewService(nil, nil, equalEndStore)
	result, err = equalEndService.ListUpcomingBookings(context.Background(), now)
	if err != nil {
		t.Fatalf("list bookings ending now: %v", err)
	}
	if len(result) != 0 {
		t.Errorf("got %d bookings ending now, want none", len(result))
	}
}
