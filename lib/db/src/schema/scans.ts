// import { pgTable, text, serial, timestamp, integer, real } from "drizzle-orm/pg-core";
// import { createInsertSchema } from "drizzle-zod";
// import { z } from "zod/v4";
// import { usersTable } from "./users";

// export const scansTable = pgTable("scans", {
//   id: serial("id").primaryKey(),
//   userId: integer("user_id").references(() => usersTable.id),
//   imagePath: text("image_path"),
//   prediction: text("prediction").notNull(),
//   confidence: real("confidence").notNull(),
//   timestamp: timestamp("timestamp", { withTimezone: true }).notNull().defaultNow(),
// });

// export const insertScanSchema = createInsertSchema(scansTable).omit({ id: true, timestamp: true });
// export type InsertScan = z.infer<typeof insertScanSchema>;
// export type Scan = typeof scansTable.$inferSelect;


import { pgTable, text, serial, timestamp, integer, real, json } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { usersTable } from "./users";

export const scansTable = pgTable("scans", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").references(() => usersTable.id),
  
  // Patient info
  patientName: text("patient_name"),
  patientId: text("patient_id"),
  
  // Prediction results (3 classes)
  prediction: text("prediction").notNull(), // Benign, Malignant, Normal
  confidence: real("confidence").notNull(),
  
  // Statistics
  totalSlices: integer("total_slices").default(0),
  validSlices: integer("valid_slices").default(0),
  malignantCount: integer("malignant_count").default(0),
  benignCount: integer("benign_count").default(0),
  normalCount: integer("normal_count").default(0),
  
  // Probabilities as JSON
  probabilities: json("probabilities").$type<{
    benign: number;
    malignant: number;
    normal: number;
  }>(),
  
  // File paths
  imagePath: text("image_path"),
  thumbnailPath: text("thumbnail_path"),
  zipPath: text("zip_path"),
  resultPath: text("result_path"),
  
  // Status
  status: text("status").default("pending"), // pending, processing, completed, failed
  
  // Timestamps
  timestamp: timestamp("timestamp", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow(),
});

export const insertScanSchema = createInsertSchema(scansTable).omit({ 
  id: true, 
  timestamp: true,
  updatedAt: true 
});

export type InsertScan = z.infer<typeof insertScanSchema>;
export type Scan = typeof scansTable.$inferSelect;