package memory

import (
	"context"

	"github.com/Chepubelka/ai-for-developers-project-386/backend/internal/availability/domain"
)

// BookingReader provides the availability service with current bookings.
// Booking persistence and creation are implemented separately from this ticket.
type BookingReader struct{}

func NewBookingReader() *BookingReader {
	return &BookingReader{}
}

func (*BookingReader) List(ctx context.Context) ([]domain.BookingInterval, error) {
	if err := ctx.Err(); err != nil {
		return nil, err
	}
	return []domain.BookingInterval{}, nil
}
