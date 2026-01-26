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
const cors = require('cors');

app.use(cors({
  origin: [
    'https://smartpa.netlify.app',
    'http://localhost:3000'
  ],
  methods: ['GET','POST','PUT','DELETE','OPTIONS'],
  credentials: true
}));

app.options('*', cors()); // important for preflight

app.use(cors(corsOptions));

app.use(express.json());
app.use('/uploads', express.static('uploads')); // Expose uploads to public access

app.use('/api/vehicles', vehicleRoutes);
app.use('/api/slots', slotRoutes);
app.use('/api/amounts', amountRoutes);
app.use('/api/auth', authRoutes); // <-- Add this line

app.get("/", (req, res)=>{res.send("backend running successfully :)")});
mongoose.connect(process.env.MONGO_URI, { useNewUrlParser: true, useUnifiedTopology: true })
.then(() => {
  console.log('MongoDB connected');
  app.listen(5000, () => console.log('Server running on http://localhost:5000'));
})
.catch(err => console.error(err));
