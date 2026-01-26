require('dns').setDefaultResultOrder('ipv4first');

const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
require('dotenv').config();

const vehicleRoutes = require('./routes/vehicleRoutes');
const slotRoutes = require('./routes/slotRoutes');
const amountRoutes = require('./routes/amountRoutes');
const authRoutes = require('./routes/authRoutes');

const app = express();

// ✅ Proper CORS for Netlify + local
const corsOptions = {
  origin: [
    'https://smartpa.netlify.app',
    'http://localhost:3000'
  ],
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
  credentials: true,
};

app.use(cors(corsOptions));
app.options('*', cors()); // ✅ handle preflight

app.use(express.json());
app.use('/uploads', express.static('uploads'));

app.use('/api/vehicles', vehicleRoutes);
app.use('/api/slots', slotRoutes);
app.use('/api/amounts', amountRoutes);
app.use('/api/auth', authRoutes);

app.get("/", (req, res) => {
  res.send("backend running successfully :)");
});

// ✅ remove deprecated options
mongoose.connect(process.env.MONGO_URI)
.then(() => {
  console.log('MongoDB connected');
  app.listen(process.env.PORT || 5000, () =>
    console.log(`Server running`)
  );
})
.catch(err => console.error(err));