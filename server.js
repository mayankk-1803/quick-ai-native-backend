import express from 'express'
import cors from 'cors'
import 'dotenv/config'

import billingRouter from "./routes/billingRoutes.js";
import aiRouter from './routes/aiRoutes.js'
import userRouter from './routes/userRoutes.js'
import connectCloudinary from './configs/cloudinary.js'


const app = express();

// DB / Cloudinary init
await connectCloudinary();

// Middlewares
app.use(
  cors({
    origin: '*', // for college demo (safe)
    methods: ['GET', 'POST', 'PUT', 'DELETE'],
    allowedHeaders: ['Content-Type', 'Authorization'],
  })
);

app.use(express.json());

// Health check
app.get('/', (req, res) => {
  res.send('🚀 Server is live');
});

// Routes
app.use('/api/ai', aiRouter);
app.use('/api/user', userRouter);
app.use("/api/billing", billingRouter);

// Server
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`✅ Server running on PORT ${PORT}`);
});
