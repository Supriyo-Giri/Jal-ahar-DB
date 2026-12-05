import crypto from 'node:crypto';
import mongoose from 'mongoose';

const NUMERIC_MEASUREMENT_FIELDS = [
  'pH',
  'Turbidity',
  'TDS',
  'Temperature',
  'EC',
  'Iron',
  'Copper',
  'Hardness',
  'Chloride',
  'Arsenic',
];

function generateRecordId() {
  return crypto.randomBytes(12).toString('hex');
}

const waterRecordSchema = new mongoose.Schema(
  {
    pH: {
      type: Number,
      required: [true, 'pH is required'],
      min: [0, 'pH cannot be negative'],
      max: [14, 'pH cannot exceed 14'],
    },
    Turbidity: {
      type: Number,
      required: [true, 'Turbidity is required'],
      min: [0, 'Turbidity cannot be negative'],
    },
    TDS: {
      type: Number,
      required: [true, 'TDS is required'],
      min: [0, 'TDS cannot be negative'],
    },
    Temperature: {
      type: Number,
      required: [true, 'Temperature is required'],
    },
    EC: {
      type: Number,
      required: [true, 'EC is required'],
      min: [0, 'EC cannot be negative'],
    },
    Iron: {
      type: Number,
      required: [true, 'Iron is required'],
      min: [0, 'Iron cannot be negative'],
    },
    Copper: {
      type: Number,
      required: [true, 'Copper is required'],
      min: [0, 'Copper cannot be negative'],
    },
    Hardness: {
      type: Number,
      required: [true, 'Hardness is required'],
      min: [0, 'Hardness cannot be negative'],
    },
    Chloride: {
      type: Number,
      required: [true, 'Chloride is required'],
      min: [0, 'Chloride cannot be negative'],
    },
    Arsenic: {
      type: Number,
      required: [true, 'Arsenic is required'],
      min: [0, 'Arsenic cannot be negative'],
    },
    record_id: {
      type: String,
      trim: true,
      unique: true,
      index: true,
      default: generateRecordId,
    },
    dataset_type: {
      type: String,
      required: [true, 'dataset_type is required'],
      trim: true,
      index: true,
      default: 'prototype_dummy',
    },
  },
  {
    collection: process.env.MONGODB_COLLECTION || 'water_records',
    versionKey: false,
    timestamps: true,
  }
);

waterRecordSchema.index({ dataset_type: 1, Arsenic: -1 });
waterRecordSchema.index({ dataset_type: 1, TDS: -1 });

export { NUMERIC_MEASUREMENT_FIELDS, generateRecordId, waterRecordSchema };

const WaterRecord =
  mongoose.models.WaterRecord || mongoose.model('WaterRecord', waterRecordSchema);

export default WaterRecord;

