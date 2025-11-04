const express = require('express');
const router = express.Router();
const Amount = require('../models/Amount');
const Vehicle = require('../models/Vehicle'); // ✅ Add this
const protect = require('../middleware/authMiddleware');
const Slot = require('../models/Slot');

// ✅ GET amounts (admin sees paid, user sees own)
router.get('/', protect, async (req, res) => {
  try {
    let amounts;

    if (req.user.isAdmin) {
      // ✅ Admin sees all: paid and unpaid
      amounts = await Amount.find().populate('userId', 'name email').sort({ exitedAt: -1 });
    } else {
      // ✅ Users only see their own
      amounts = await Amount.find({ userId: req.user._id }).sort({ exitedAt: -1 });
    }

    res.json(amounts);
  } catch (error) {
    res.status(500).json({ message: 'Failed to fetch amounts' });
  }
});

// ✅ PATCH: Mark as paid (user action)
router.patch('/:id/pay', protect, async (req, res) => {
  try {
    const amount = await Amount.findById(req.params.id);

    if (!amount) {
      return res.status(404).json({ message: 'Amount not found' });
    }

    if (amount.userId.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Not authorized' });
    }

    // ✅ Mark as paid
    amount.paid = true;
    await amount.save();

    // ✅ Automatically free the slot only if it's currently occupied
    const slot = await Slot.findOne({ slotNumber: amount.slot });
    if (slot && slot.isOccupied) {
      slot.isOccupied = false;
      slot.bookedBy = null;
      await slot.save();
    }

    res.json({ message: 'Marked as paid and slot updated if necessary' });
  } catch (error) {
    console.error('Payment error:', error);
    res.status(500).json({ message: 'Failed to mark as paid' });
  }
});


// ✅ DELETE: Admin deletes paid records

router.delete('/:id', protect, async (req, res) => {
  try {
    const amount = await Amount.findById(req.params.id);
    if (!amount) return res.status(404).json({ message: 'Amount not found' });

    if (!req.user.isAdmin) {
      return res.status(403).json({ message: 'Only admin can delete paid records' });
    }

    // ❌ Don't delete based on compound filter — it may not match
    const vehicle = await Vehicle.findOne({
      number: amount.number,
      userId: amount.userId,
    });

    if (vehicle) {
      await vehicle.deleteOne(); // ✅ Remove vehicle from DB
    } else {
      console.warn(`Vehicle not found for amount ID: ${amount._id}`);
    }

     // ✅ Mark slot as available
    const slot = await Slot.findOne({ slotNumber: amount.slot });
    if (slot) {
      slot.isOccupied = false;
      slot.bookedBy = null;
      await slot.save();
    } else {
      console.warn(`Slot not found for slotNumber: ${amount.slot}`);
    }

    await amount.deleteOne(); // ✅ Now delete amount
    res.json({ message: 'Payment completed and user booking deleted.' });

  } catch (error) {
    console.error('Delete error:', error);
    res.status(500).json({ message: 'Failed to delete record' });
  }
});


module.exports = router;
