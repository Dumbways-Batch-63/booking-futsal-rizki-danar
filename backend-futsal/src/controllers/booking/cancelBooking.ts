import { Request, Response } from "express";
import { prisma } from "../../prisma/client";
import { verifyToken } from "../../utils/jwt";

/**
 * Cancel a booking
 * Users can cancel their own pending/confirmed bookings
 */
export const cancelBooking = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const token = req.headers.authorization?.split(" ")[1];

    if (!token) {
      return res.status(401).json({
        success: false,
        message: "User not authenticated",
      });
    }

    const decoded = verifyToken(token);
    const customerId = decoded.id;

    // Find booking and verify ownership
    const booking = await prisma.bookings.findFirst({
      where: {
        id: parseInt(id),
        customer_id: Number(customerId),
      },
    });

    if (!booking) {
      return res.status(404).json({
        success: false,
        message: "Booking not found or unauthorized",
      });
    }

    // Validate booking status
    if (booking.status === "cancelled") {
      return res.status(400).json({
        success: false,
        message: "Booking is already cancelled",
      });
    }

    if (booking.status === "completed") {
      return res.status(400).json({
        success: false,
        message: "Cannot cancel completed booking",
      });
    }

    // Cancel the booking
    const cancelledBooking = await prisma.bookings.update({
      where: { id: parseInt(id) },
      data: { status: "cancelled" },
      include: {
        field: {
          select: {
            name: true,
            field_type: true,
            price_per_hour: true,
          },
        },
        customer: {
          select: {
            full_name: true,
            email: true,
            phone: true,
          },
        },
      },
    });

    res.status(200).json({
      success: true,
      message: "Booking cancelled successfully",
      data: cancelledBooking,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Error cancelling booking",
      error: error instanceof Error ? error.message : error,
    });
  }
};
