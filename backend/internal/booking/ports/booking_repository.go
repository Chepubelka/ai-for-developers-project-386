package ports

import (
	"context"

	bookingdomain "github.com/Chepubelka/ai-for-developers-project-386/backend/internal/booking/domain"
)

type BookingRepository interface {
	CreateIfAvailable(context.Context, bookingdomain.Booking) error
	ListBookings(context.Context) ([]bookingdomain.Booking, error)
}
