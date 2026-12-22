package domain

import (
	"errors"
	"fmt"
	"time"
)

var (
	ErrSlotUnavailable = errors.New("slot is unavailable")
	ErrInvalidBooking  = errors.New("booking is invalid")
)

type Booking struct {
	MeetingTypeID   string
	MeetingTypeName string
	StartsAt        time.Time
	EndsAt          time.Time
	Name            string
	Email           string
}

type CreateRequest struct {
	MeetingTypeID string
	StartsAt      time.Time
	Name          string
	Email         string
}

type ValidationError struct {
	Fields map[string]string
}

func (e ValidationError) Error() string {
	return fmt.Sprintf("%s: %v", ErrInvalidBooking, e.Fields)
}

func (e ValidationError) Is(target error) bool {
	return target == ErrInvalidBooking
}
