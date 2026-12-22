package domain

import "time"

const TimeZone = "Europe/Moscow"

type BookingInterval struct {
	StartsAt time.Time
	EndsAt   time.Time
}

type Slot struct {
	StartsAt time.Time
	EndsAt   time.Time
}

type DateAvailability struct {
	Date  string
	Slots []Slot
}

type Availability struct {
	TimeZone string
	Dates    []DateAvailability
}
