// how the server responds to http methods is defined by routes
// vehicleRoutes.js
const express = require('express');
const router = express.Router();
const Vehicle = require('../models/Vehicle');
const Amount = require('../models/Amount');
const protect = require('../middleware/authMiddleware');

// Get all vehicles for logged-in user
router.get('/', protect, async (req, res) => {
  let vehicles;

  if (req.user.isAdmin) {
    // Admin sees all bookings
    vehicles = await Vehicle.find().populate('userId', 'name email');
  } else {
    // User sees only their own bookings
    vehicles = await Vehicle.find({ userId: req.user._id });
  }

  res.json(vehicles);
});


// Create a new vehicle for the user
router.post('/', protect, async (req, res) => {
  try {
    const { number, owner, slot } = req.body;

    if (!number || !owner || !slot) {
      return res.status(400).json({ message: 'All fields required' });
    }

    const vehicle = await Vehicle.create({
      number,
      owner,
      slot,
      parkedAt: new Date(),
      userId: req.user._id // Optional: if you want to associate it with a user
    });

    res.status(201).json(vehicle);
  } catch (err) {
    console.error('Vehicle create error:', err);
    res.status(500).json({ message: 'Server error creating vehicle' });
  }
});

// Mark a vehicle as notified
router.put('/:id/notify', protect, async (req, res) => {
  try {
    const vehicle = await Vehicle.findById(req.params.id);
    if (!vehicle) return res.status(404).json({ message: 'Vehicle not found' });

    // Already notified? Skip
    if (vehicle.notified) {
      return res.status(400).json({ message: 'Already notified' });
    }

    // Calculate amount
    const parkedAt = vehicle.parkedAt || new Date();
    const exitedAt = new Date();
    const hours = Math.ceil((exitedAt - parkedAt) / (1000 * 60 * 60));
    const totalAmount = hours * 10;

    // Create amount entry
    await Amount.create({
      number: vehicle.number,
      owner: vehicle.owner,
      slot: vehicle.slot,
      parkedAt,
      exitedAt,
      totalAmount,
      userId: vehicle.userId,
      paid: false
    });

    // Mark vehicle as notified
    vehicle.notified = true;
    await vehicle.save();

    res.json({ message: 'Vehicle notified and amount created' });
  } catch (err) {
    console.error('Notify error:', err);
    res.status(500).json({ message: 'Failed to notify user' });
  }
});




module.exports = router;
