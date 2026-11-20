import { PrismaClient } from "@prisma/client";
import sharp from "sharp";
import { mkdir, writeFile } from "fs/promises";
import path from "path";

const db = new PrismaClient();

const UPLOAD_DIR = process.env.UPLOAD_DIR ?? "./uploads";

const COLORS = [
  "#2563eb", "#0d9488", "#7c3aed", "#dc2626", "#ea580c", "#16a34a",
  "#0891b2", "#be185d", "#4d7c0f", "#9333ea", "#0284c7", "#b45309",
];

/** Generate a simple numbered placeholder image (doctor replaces later). */
async function makePlaceholder(idx: number): Promise<string> {
  const w = 400;
  const h = 300;
  const color = COLORS[idx % COLORS.length];
  const svg = `<svg width="${w}" height="${h}" xmlns="http://www.w3.org/2000/svg">
    <rect width="${w}" height="${h}" fill="${color}"/>
    <circle cx="${w / 2}" cy="${h / 2}" r="80" fill="rgba(255,255,255,0.25)"/>
    <text x="50%" y="58%" font-family="sans-serif" font-size="72" fill="white" text-anchor="middle">${idx + 1}</text>
  </svg>`;
  const buf = await sharp(Buffer.from(svg))
    .webp({ quality: 80 })
    .toBuffer();
  const fileName = `seed-${idx + 1}.webp`;
  const dir = path.resolve(process.cwd(), UPLOAD_DIR, "postures");
  await mkdir(dir, { recursive: true });
  await writeFile(path.join(dir, fileName), buf);
  return `/uploads/postures/${fileName}`;
}

interface StarterPosture {
  title: string;
  category: string;
  description: string;
  steps: string;
  shortInstruction: string;
  reps: number;
  sets: number;
  holdSecs: number;
  precautions: string;
}

const STARTER_POSTURES: StarterPosture[] = [
  {
    title: "Chin Tucks",
    category: "neck",
    description: "Strengthens deep neck flexors and improves forward head posture.",
    steps: "Sit or stand tall.\nGently glide your chin straight back, making a double chin.\nHold for 5 seconds.\nRelax and repeat.",
    shortInstruction: "Glide chin straight back, hold 5s",
    reps: 10, sets: 3, holdSecs: 5,
    precautions: "Do not tilt the head up or down.",
  },
  {
    title: "Neck Side Stretch",
    category: "neck",
    description: "Stretches the upper trapezius and side neck muscles.",
    steps: "Sit tall.\nTilt your right ear toward your right shoulder.\nGently hold for 20 seconds.\nRepeat on the left side.",
    shortInstruction: "Tilt ear to shoulder, hold 20s",
    reps: 3, sets: 2, holdSecs: 20,
    precautions: "Keep shoulders relaxed; do not pull the head.",
  },
  {
    title: "Shoulder Rolls",
    category: "shoulder",
    description: "Loosens the shoulder girdle and relieves upper back tension.",
    steps: "Stand with arms relaxed.\nRoll shoulders up, back and down in a circle.\nRepeat in the opposite direction.",
    shortInstruction: "Roll shoulders in slow circles",
    reps: 10, sets: 2, holdSecs: 0,
    precautions: "Keep movements slow and controlled.",
  },
  {
    title: "Doorway Chest Stretch",
    category: "shoulder",
    description: "Opens the chest and front of the shoulders.",
    steps: "Stand in a doorway.\nPlace forearms on the frame at shoulder height.\nStep one foot forward until you feel a stretch.\nHold, then step back.",
    shortInstruction: "Lean into doorway, hold 20s",
    reps: 3, sets: 2, holdSecs: 20,
    precautions: "Do not push through sharp shoulder pain.",
  },
  {
    title: "Cat-Cow Stretch",
    category: "back",
    description: "Mobilises the whole spine and eases stiffness.",
    steps: "Start on hands and knees.\nInhale, drop belly and lift head (Cow).\nExhale, round back and tuck chin (Cat).\nMove slowly between the two.",
    shortInstruction: "Alternate arching and rounding back",
    reps: 10, sets: 2, holdSecs: 0,
    precautions: "Keep neck in line with the spine.",
  },
  {
    title: "Child's Pose",
    category: "back",
    description: "Gently stretches the lower back and hips.",
    steps: "Kneel on the floor, sit back on heels.\nReach arms forward and rest forehead down.\nBreathe and hold.",
    shortInstruction: "Sit back on heels, reach forward",
    reps: 1, sets: 3, holdSecs: 30,
    precautions: "Skip if kneeling is painful.",
  },
  {
    title: "Pelvic Tilts",
    category: "back",
    description: "Wakes up the deep core and relieves low back pressure.",
    steps: "Lie on your back, knees bent.\nGently flatten your lower back into the floor.\nHold, then release.",
    shortInstruction: "Flatten low back, hold 5s",
    reps: 10, sets: 3, holdSecs: 5,
    precautions: "Do not hold your breath.",
  },
  {
    title: "Knee-to-Chest Stretch",
    category: "back",
    description: "Stretches the lower back and glutes.",
    steps: "Lie on your back.\nPull one knee gently toward your chest.\nHold, then switch legs.",
    shortInstruction: "Pull knee to chest, hold 20s",
    reps: 3, sets: 2, holdSecs: 20,
    precautions: "Keep the opposite leg relaxed.",
  },
  {
    title: "Straight Leg Raise",
    category: "knee",
    description: "Strengthens the quadriceps without loading the knee.",
    steps: "Lie on your back, one leg bent.\nTighten the thigh of the straight leg.\nRaise it to knee height, lower slowly.",
    shortInstruction: "Raise straight leg, lower slowly",
    reps: 10, sets: 3, holdSecs: 0,
    precautions: "Keep the back flat on the floor.",
  },
  {
    title: "Quad Sets",
    category: "knee",
    description: "Re-activates the quadriceps after injury or surgery.",
    steps: "Sit or lie with legs straight.\nPress the back of the knee into the floor.\nHold the tighten, then release.",
    shortInstruction: "Press knee down, hold 5s",
    reps: 10, sets: 3, holdSecs: 5,
    precautions: "Stop if the knee gives way.",
  },
  {
    title: "Heel Slides",
    category: "knee",
    description: "Restores gentle knee bend range of motion.",
    steps: "Lie on your back, legs straight.\nSlowly slide one heel toward you, bending the knee.\nSlide back out straight.",
    shortInstruction: "Slide heel in and out slowly",
    reps: 10, sets: 2, holdSecs: 0,
    precautions: "Stay within a pain-free range.",
  },
  {
    title: "Glute Bridges",
    category: "hip",
    description: "Strengthens glutes and supports the lower back.",
    steps: "Lie on your back, knees bent, feet flat.\nSqueeze glutes and lift hips.\nHold briefly, lower slowly.",
    shortInstruction: "Lift hips, squeeze glutes",
    reps: 12, sets: 3, holdSecs: 3,
    precautions: "Do not arch the lower back.",
  },
];

async function main() {
  // Default settings row (FR-ST1). /setup will overwrite the names.
  await db.settings.upsert({
    where: { id: 1 },
    update: {},
    create: {
      id: 1,
      businessName: "PhysioCare Clinic",
      doctorName: "Dr. A. Khan",
      qualifications: "DPT",
      sessionPrice: 1500,
      currency: "PKR",
      printTagline: "Move better, live better",
      printFooterText: "Bring this sheet to your next visit",
      showQrOnPrint: true,
    },
  });

  const existing = await db.posture.count();
  if (existing === 0) {
    for (let i = 0; i < STARTER_POSTURES.length; i++) {
      const p = STARTER_POSTURES[i];
      const imagePath = await makePlaceholder(i);
      await db.posture.create({
        data: {
          title: p.title,
          category: p.category,
          imagePath,
          description: p.description,
          steps: p.steps,
          defaultReps: p.reps,
          defaultSets: p.sets,
          defaultHoldSecs: p.holdSecs,
          precautions: p.precautions,
          shortInstruction: p.shortInstruction,
          isActive: true,
        },
      });
    }
    console.log(`Seeded ${STARTER_POSTURES.length} starter postures.`);
  } else {
    console.log("Postures already seeded, skipping.");
  }
}

main()
  .then(() => db.$disconnect())
  .catch((e) => {
    console.error(e);
    process.exit(1);
  });
