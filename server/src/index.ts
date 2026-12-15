import mongoose from "mongoose";
import { createApp } from "./app";
import { config } from "./config";

await mongoose.connect(config.mongoUri, { serverSelectionTimeoutMS: 10_000 });
console.log(`Connected to MongoDB database "${mongoose.connection.name}"`);
createApp().listen(config.port, () => console.log(`Assisi Connect API listening on port ${config.port}`));
