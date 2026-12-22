package memory

import (
	"context"
	"sync"

	availabilitydomain "github.com/Chepubelka/ai-for-developers-project-386/backend/internal/availability/domain"
	bookingdomain "github.com/Chepubelka/ai-for-developers-project-386/backend/internal/booking/domain"
)

type BookingRepository struct {
	mu       sync.RWMutex
	bookings []bookingdomain.Booking
}

func NewBookingRepository() *BookingRepository {
	return &BookingRepository{bookings: []bookingdomain.Booking{}}
}

func (r *BookingRepository) List(ctx context.Context) ([]availabilitydomain.BookingInterval, error) {
	if err := ctx.Err(); err != nil {
		return nil, err
	}

	r.mu.RLock()
	defer r.mu.RUnlock()
	if err := ctx.Err(); err != nil {
		return nil, err
	}

	bookings := make([]availabilitydomain.BookingInterval, 0, len(r.bookings))
	for _, booking := range r.bookings {
		bookings = append(bookings, availabilitydomain.BookingInterval{
			StartsAt: booking.StartsAt,
			EndsAt:   booking.EndsAt,
		})
	}
	return bookings, nil
}

func (r *BookingRepository) CreateIfAvailable(ctx context.Context, booking bookingdomain.Booking) error {
	if err := ctx.Err(); err != nil {
		return err
	}

	r.mu.Lock()
	defer r.mu.Unlock()
	if err := ctx.Err(); err != nil {
		return err
	}

	for _, existing := range r.bookings {
		if booking.StartsAt.Before(existing.EndsAt) && existing.StartsAt.Before(booking.EndsAt) {
			return bookingdomain.ErrSlotUnavailable
		}
	}
	r.bookings = append(r.bookings, booking)
	return nil
}

func (r *BookingRepository) ListBookings(ctx context.Context) ([]bookingdomain.Booking, error) {
	if err := ctx.Err(); err != nil {
		return nil, err
	}

	r.mu.RLock()
	defer r.mu.RUnlock()
	if err := ctx.Err(); err != nil {
		return nil, err
	}

	bookings := make([]bookingdomain.Booking, len(r.bookings))
	copy(bookings, r.bookings)
	return bookings, nil
}
