import { PrismaClient } from '@prisma/client';
import { v4 as uuidv4 } from 'uuid';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Seeding ARIP database...\n');

  // ─── USERS ────────────────────────────────────────────────────────────────
  const athleteId = uuidv4();
  const doctorId = uuidv4();
  const coachId = uuidv4();
  const athlete2Id = uuidv4();

  // Create athlete user
  const athlete = await prisma.user.upsert({
    where: { email: 'marcus.johnson@athlete.arip' },
    update: {},
    create: {
      id: athleteId,
      email: 'marcus.johnson@athlete.arip',
      name: 'Marcus Johnson',
      role: 'athlete',
      googleId: 'google_athlete_001',
      profilePhotoUrl: 'https://api.dicebear.com/7.x/avataaars/svg?seed=Marcus',
      athleteProfile: {
        create: {
          sport: 'Football',
          age: 24,
          heightCm: 183.5,
          weightKg: 85.2,
          medicalHistory: 'No prior surgeries. History of mild ankle sprains.',
          emergencyContact: 'Sarah Johnson (Mother) - +1-555-0101',
        },
      },
    },
  });
  console.log(`✅ Athlete: ${athlete.name}`);

  // Create second athlete
  const athlete2 = await prisma.user.upsert({
    where: { email: 'sarah.chen@athlete.arip' },
    update: {},
    create: {
      id: athlete2Id,
      email: 'sarah.chen@athlete.arip',
      name: 'Sarah Chen',
      role: 'athlete',
      googleId: 'google_athlete_002',
      profilePhotoUrl: 'https://api.dicebear.com/7.x/avataaars/svg?seed=Sarah',
      athleteProfile: {
        create: {
          sport: 'Basketball',
          age: 22,
          heightCm: 170.0,
          weightKg: 65.0,
          medicalHistory: 'ACL surgery 2023.',
          emergencyContact: 'Li Chen (Father) - +1-555-0202',
        },
      },
    },
  });
  console.log(`✅ Athlete: ${athlete2.name}`);

  // Create doctor user
  const doctor = await prisma.user.upsert({
    where: { email: 'dr.amanda.ross@hospital.arip' },
    update: {},
    create: {
      id: doctorId,
      email: 'dr.amanda.ross@hospital.arip',
      name: 'Dr. Amanda Ross',
      role: 'doctor',
      googleId: 'google_doctor_001',
      profilePhotoUrl: 'https://api.dicebear.com/7.x/avataaars/svg?seed=Amanda',
      doctorProfile: {
        create: {
          specialization: 'Sports Medicine & Physiotherapy',
          licenseNumber: 'MD-2019-78432',
          hospitalAffiliation: 'Elite Sports Medical Center',
        },
      },
    },
  });
  console.log(`✅ Doctor: ${doctor.name}`);

  // Create coach user
  const coach = await prisma.user.upsert({
    where: { email: 'coach.mike.torres@team.arip' },
    update: {},
    create: {
      id: coachId,
      email: 'coach.mike.torres@team.arip',
      name: 'Coach Mike Torres',
      role: 'coach',
      googleId: 'google_coach_001',
      profilePhotoUrl: 'https://api.dicebear.com/7.x/avataaars/svg?seed=Mike',
      coachProfile: {
        create: {
          teamName: 'Riverside Thunderbolts',
          sportFocus: 'Football',
        },
      },
    },
  });
  console.log(`✅ Coach: ${coach.name}`);

  // ─── ACCESS PERMISSIONS ───────────────────────────────────────────────────
  await prisma.accessPermission.upsert({
    where: { id: '11111111-1111-1111-1111-111111111111' },
    update: {},
    create: {
      id: '11111111-1111-1111-1111-111111111111',
      athleteId: athleteId,
      grantedToId: doctorId,
      role: 'doctor',
      status: 'accepted',
      invitedAt: new Date('2024-11-01'),
      respondedAt: new Date('2024-11-02'),
    },
  });

  await prisma.accessPermission.upsert({
    where: { id: '22222222-2222-2222-2222-222222222222' },
    update: {},
    create: {
      id: '22222222-2222-2222-2222-222222222222',
      athleteId: athleteId,
      grantedToId: coachId,
      role: 'coach',
      status: 'accepted',
      invitedAt: new Date('2024-11-01'),
      respondedAt: new Date('2024-11-02'),
    },
  });
  console.log('✅ Access permissions created');

  // ─── INJURIES ─────────────────────────────────────────────────────────────
  const injuryId = uuidv4();
  const injury = await prisma.injury.upsert({
    where: { id: injuryId },
    update: {},
    create: {
      id: injuryId,
      athleteId: athleteId,
      doctorId: doctorId,
      injuryType: 'ACL Tear',
      injuryDate: new Date('2024-10-15'),
      injuryLocation: 'Left Knee',
      severity: 'moderate',
      notes:
        'Grade II ACL tear sustained during match. No surgical intervention required. Conservative rehabilitation protocol initiated.',
      isActive: true,
    },
  });
  console.log(`✅ Injury: ${injury.injuryType}`);

  const injury2Id = uuidv4();
  await prisma.injury.upsert({
    where: { id: injury2Id },
    update: {},
    create: {
      id: injury2Id,
      athleteId: athlete2Id,
      doctorId: doctorId,
      injuryType: 'Hamstring Strain',
      injuryDate: new Date('2024-09-20'),
      injuryLocation: 'Right Hamstring',
      severity: 'mild',
      notes: 'Grade I hamstring strain. Standard physiotherapy protocol.',
      isActive: true,
    },
  });

  // ─── EXERCISES ────────────────────────────────────────────────────────────
  const exercises = [
    {
      id: uuidv4(),
      name: 'Quad Sets',
      description: 'Tighten thigh muscle, push knee down into floor. Hold for 10 seconds.',
      targetMuscle: 'Quadriceps',
      injuryType: 'ACL Tear',
      difficulty: 'easy' as const,
      durationMinutes: 10,
      repetitions: 10,
      sets: 3,
      phase: 'acute',
    },
    {
      id: uuidv4(),
      name: 'Straight Leg Raises',
      description: 'Lying down, lift straight leg to 45° and hold briefly.',
      targetMuscle: 'Quadriceps, Hip Flexors',
      injuryType: 'ACL Tear',
      difficulty: 'easy' as const,
      durationMinutes: 10,
      repetitions: 10,
      sets: 3,
      phase: 'acute',
    },
    {
      id: uuidv4(),
      name: 'Stationary Cycling',
      description: 'Low resistance cycling to improve range of motion without impact.',
      targetMuscle: 'Quadriceps, Hamstrings',
      injuryType: 'ACL Tear',
      difficulty: 'medium' as const,
      durationMinutes: 15,
      repetitions: null,
      sets: 1,
      phase: 'sub-acute',
    },
    {
      id: uuidv4(),
      name: 'Wall Sits',
      description: 'Lean against wall, slide down to 60° knee angle and hold.',
      targetMuscle: 'Quadriceps, Glutes',
      injuryType: 'ACL Tear',
      difficulty: 'medium' as const,
      durationMinutes: 8,
      repetitions: null,
      sets: 3,
      phase: 'rehabilitation',
    },
    {
      id: uuidv4(),
      name: 'Eccentric Heel Drops',
      description: 'Rise on both feet on edge of step, lower on one foot slowly.',
      targetMuscle: 'Gastrocnemius, Soleus',
      injuryType: 'Achilles Tendinitis',
      difficulty: 'medium' as const,
      durationMinutes: 10,
      repetitions: 15,
      sets: 3,
      phase: 'rehabilitation',
    },
    {
      id: uuidv4(),
      name: 'Pendulum Swings',
      description: 'Lean forward, let arm hang and swing in small circles using gravity.',
      targetMuscle: 'Shoulder Rotator Cuff',
      injuryType: 'Rotator Cuff Injury',
      difficulty: 'easy' as const,
      durationMinutes: 5,
      repetitions: null,
      sets: 3,
      phase: 'acute',
    },
    {
      id: uuidv4(),
      name: 'Nordic Hamstring Curls',
      description: 'Partner holds ankles, slowly lower body forward maintaining straight back.',
      targetMuscle: 'Hamstrings',
      injuryType: 'Hamstring Strain',
      difficulty: 'hard' as const,
      durationMinutes: 12,
      repetitions: 5,
      sets: 3,
      phase: 'return-to-play',
    },
    {
      id: uuidv4(),
      name: 'Single-Leg Balance',
      description: 'Stand on affected leg, progress from eyes open to eyes closed.',
      targetMuscle: 'Ankle Stabilizers, Core',
      injuryType: 'Ankle Sprain',
      difficulty: 'easy' as const,
      durationMinutes: 10,
      repetitions: null,
      sets: 3,
      phase: 'sub-acute',
    },
  ];

  for (const ex of exercises) {
    await prisma.exerciseLibrary.upsert({
      where: { id: ex.id },
      update: {},
      create: { ...ex, createdBy: doctorId },
    });
  }
  console.log(`✅ ${exercises.length} exercises created`);

  // ─── EXERCISE LOGS ────────────────────────────────────────────────────────
  const allExercises = await prisma.exerciseLibrary.findMany({ take: 4 });
  const today = new Date();
  for (let i = 0; i < 7; i++) {
    const date = new Date(today);
    date.setDate(date.getDate() - i);
    await prisma.exerciseLog.create({
      data: {
        id: uuidv4(),
        athleteId: athleteId,
        exerciseId: allExercises[i % allExercises.length].id,
        scheduledDate: date,
        completedAt: i < 5 ? date : null,
        status: i < 5 ? 'completed' : i === 5 ? 'skipped' : 'pending',
        painLevel: Math.max(0, 5 - i),
        notes: i < 5 ? 'Completed as prescribed' : null,
      },
    });
  }
  console.log('✅ Exercise logs created');

  // ─── MEDICATIONS ──────────────────────────────────────────────────────────
  await prisma.medicationRecord.create({
    data: {
      id: uuidv4(),
      athleteId: athleteId,
      doctorId: doctorId,
      medicationName: 'Ibuprofen',
      dosage: '400mg',
      frequency: 'Twice daily with food',
      startDate: new Date('2024-10-16'),
      endDate: new Date('2024-11-16'),
      reminderEmail: true,
      reminderPush: true,
      adherenceLog: {},
    },
  });

  await prisma.medicationRecord.create({
    data: {
      id: uuidv4(),
      athleteId: athleteId,
      doctorId: doctorId,
      medicationName: 'Omega-3 Fish Oil',
      dosage: '1000mg',
      frequency: 'Once daily with breakfast',
      startDate: new Date('2024-10-16'),
      endDate: new Date('2025-01-16'),
      reminderEmail: false,
      reminderPush: true,
      adherenceLog: {},
    },
  });
  console.log('✅ Medications created');

  // ─── PROGRESS RECORDS ─────────────────────────────────────────────────────
  const progressData = [
    { daysAgo: 30, pain: 8, mobility: 35, strength: 40, balance: 45, rom: 65 },
    { daysAgo: 25, pain: 7, mobility: 42, strength: 45, balance: 50, rom: 72 },
    { daysAgo: 20, pain: 6, mobility: 50, strength: 52, balance: 58, rom: 80 },
    { daysAgo: 15, pain: 5, mobility: 58, strength: 60, balance: 65, rom: 88 },
    { daysAgo: 10, pain: 4, mobility: 65, strength: 68, balance: 70, rom: 95 },
    { daysAgo: 5, pain: 3, mobility: 72, strength: 75, balance: 76, rom: 102 },
    { daysAgo: 0, pain: 2, mobility: 78, strength: 80, balance: 82, rom: 110 },
  ];

  for (const p of progressData) {
    const date = new Date(today);
    date.setDate(date.getDate() - p.daysAgo);
    await prisma.progressRecord.create({
      data: {
        id: uuidv4(),
        athleteId: athleteId,
        recordedAt: date,
        painLevel: p.pain,
        mobilityScore: p.mobility,
        strengthScore: p.strength,
        balanceScore: p.balance,
        rangeOfMotion: p.rom,
        notes: `Day ${30 - p.daysAgo} of recovery`,
      },
    });
  }
  console.log('✅ Progress records created');

  // ─── MOBILITY ASSESSMENTS ─────────────────────────────────────────────────
  const mobilityData = [
    { daysAgo: 30, mobility: 35, symmetry: 65, stability: 60, gait: 55 },
    { daysAgo: 20, mobility: 50, symmetry: 72, stability: 68, gait: 65 },
    { daysAgo: 10, mobility: 65, symmetry: 80, stability: 76, gait: 75 },
    { daysAgo: 0, mobility: 78, symmetry: 88, stability: 84, gait: 82 },
  ];

  for (const m of mobilityData) {
    const date = new Date(today);
    date.setDate(date.getDate() - m.daysAgo);
    await prisma.mobilityAssessment.create({
      data: {
        id: uuidv4(),
        athleteId: athleteId,
        assessedAt: date,
        symmetryScore: m.symmetry,
        stabilityScore: m.stability,
        gaitScore: m.gait,
        mobilityPercentage: m.mobility,
        rangeOfMotion: m.mobility * 1.35,
        flexion: m.mobility * 1.1,
        extension: m.mobility * 0.5,
        severityScore: m.mobility,
        severityLabel: m.mobility >= 70 ? 'mild' : m.mobility >= 40 ? 'moderate' : 'severe',
        reinjuryRisk: m.mobility >= 70 ? 'low' : m.mobility >= 50 ? 'medium' : 'high',
        jointAngles: {
          leftKnee: 125,
          rightKnee: 128,
          leftHip: 115,
          rightHip: 118,
        },
      },
    });
  }
  console.log('✅ Mobility assessments created');

  // ─── RECOVERY PREDICTIONS ─────────────────────────────────────────────────
  await prisma.recoveryPrediction.create({
    data: {
      id: uuidv4(),
      athleteId: athleteId,
      injuryId: injuryId,
      predictedAt: new Date(),
      recoveryPercentage: 62.5,
      predictedRecoveryDate: new Date(Date.now() + 60 * 24 * 60 * 60 * 1000),
      returnToPlayDate: new Date(Date.now() + 75 * 24 * 60 * 60 * 1000),
      modelUsed: 'xgboost_recovery_v1',
      inputFeatures: {
        days_since_injury: 30,
        severity: 'moderate',
        injury_type: 'ACL Tear',
        mobility_pct: 78,
        pain_level: 2,
        compliance_rate: 0.85,
      },
      confidenceScore: 0.87,
    },
  });
  console.log('✅ Recovery prediction created');

  // ─── CALENDAR EVENTS ──────────────────────────────────────────────────────
  const futureDate = (days: number, hour = 9) => {
    const d = new Date();
    d.setDate(d.getDate() + days);
    d.setHours(hour, 0, 0, 0);
    return d;
  };

  const calendarItems = [
    { type: 'exercise' as const, title: 'Morning Quad Sets', days: 0, hour: 7, duration: 20 },
    { type: 'exercise' as const, title: 'Stationary Cycling', days: 0, hour: 9, duration: 15 },
    { type: 'medication' as const, title: 'Ibuprofen 400mg', days: 0, hour: 8, duration: 5 },
    { type: 'medication' as const, title: 'Ibuprofen 400mg', days: 0, hour: 20, duration: 5 },
    { type: 'assessment' as const, title: 'Weekly Mobility Assessment', days: 1, hour: 10, duration: 30 },
    { type: 'appointment' as const, title: 'Check-up with Dr. Ross', days: 3, hour: 14, duration: 60 },
    { type: 'exercise' as const, title: 'Wall Sits + Balance Training', days: 1, hour: 9, duration: 25 },
    { type: 'exercise' as const, title: 'Stationary Cycling', days: 2, hour: 9, duration: 15 },
    { type: 'appointment' as const, title: 'Physiotherapy Session', days: 7, hour: 11, duration: 60 },
  ];

  for (const item of calendarItems) {
    await prisma.calendarEvent.create({
      data: {
        id: uuidv4(),
        athleteId: athleteId,
        eventType: item.type,
        title: item.title,
        scheduledAt: futureDate(item.days, item.hour),
        durationMinutes: item.duration,
        isCompleted: false,
        createdBy: item.type === 'exercise' || item.type === 'medication' ? doctorId : doctorId,
      },
    });
  }
  console.log('✅ Calendar events created');

  // ─── NOTIFICATIONS ────────────────────────────────────────────────────────
  await prisma.notification.createMany({
    data: [
      {
        id: uuidv4(),
        userId: athleteId,
        type: 'exercise',
        title: 'Exercise Due Today',
        body: 'Your morning quad sets are scheduled for 7:00 AM.',
        isRead: false,
        sentVia: { email: false, push: true, in_app: true },
      },
      {
        id: uuidv4(),
        userId: athleteId,
        type: 'medication',
        title: 'Medication Reminder',
        body: 'Time to take Ibuprofen 400mg with food.',
        isRead: true,
        sentVia: { email: true, push: true, in_app: true },
      },
      {
        id: uuidv4(),
        userId: athleteId,
        type: 'milestone',
        title: '🎉 Milestone Reached!',
        body: 'You have reached 75% mobility recovery. Great progress!',
        isRead: false,
        sentVia: { email: true, push: true, in_app: true },
      },
      {
        id: uuidv4(),
        userId: doctorId,
        type: 'assessment',
        title: 'Assessment Results Ready',
        body: 'Marcus Johnson completed mobility assessment. Review required.',
        isRead: false,
        sentVia: { email: true, push: false, in_app: true },
      },
    ],
    skipDuplicates: true,
  });
  console.log('✅ Notifications created');

  // ─── MESSAGES ─────────────────────────────────────────────────────────────
  const messages = [
    { sender: doctorId, receiver: athleteId, content: 'Hi Marcus, how is the knee feeling today?', minutesAgo: 60 },
    { sender: athleteId, receiver: doctorId, content: 'Much better Dr. Ross! Pain is down to 2/10 today.', minutesAgo: 55 },
    { sender: doctorId, receiver: athleteId, content: 'Great progress! Keep up with the quad sets. See you Thursday.', minutesAgo: 50 },
    { sender: coachId, receiver: athleteId, content: 'Marcus, checking in. Team misses you. Recovery going well?', minutesAgo: 120 },
    { sender: athleteId, receiver: coachId, content: 'Getting there Coach! Dr. Ross says maybe 8 more weeks.', minutesAgo: 110 },
  ];

  for (const msg of messages) {
    const sentAt = new Date(Date.now() - msg.minutesAgo * 60 * 1000);
    await prisma.message.create({
      data: {
        id: uuidv4(),
        senderId: msg.sender,
        receiverId: msg.receiver,
        content: msg.content,
        sentAt,
        isRead: msg.minutesAgo > 55,
      },
    });
  }
  console.log('✅ Messages created');

  // ─── WEARABLE DATA ────────────────────────────────────────────────────────
  for (let i = 6; i >= 0; i--) {
    const date = new Date();
    date.setDate(date.getDate() - i);
    await prisma.wearableData.create({
      data: {
        id: uuidv4(),
        athleteId: athleteId,
        recordedAt: date,
        source: 'google_fit',
        heartRate: 68 + Math.floor(Math.random() * 12),
        pulse: 68 + Math.floor(Math.random() * 12),
        caloriesBurned: 1800 + Math.random() * 400,
        steps: 4000 + Math.floor(Math.random() * 3000),
        sleepHours: 6.5 + Math.random() * 2,
        workoutDurationMinutes: 25 + Math.floor(Math.random() * 20),
      },
    });
  }
  console.log('✅ Wearable data created');

  // ─── AUDIT LOGS ───────────────────────────────────────────────────────────
  await prisma.auditLog.createMany({
    data: [
      {
        id: uuidv4(),
        actorId: doctorId,
        action: 'VIEW_ATHLETE_PROFILE',
        targetTable: 'users',
        targetId: athleteId,
        ipAddress: '192.168.1.100',
        metadata: { accessed_fields: ['injuries', 'progress', 'mobility'] },
      },
      {
        id: uuidv4(),
        actorId: doctorId,
        action: 'CREATE_INJURY',
        targetTable: 'injuries',
        targetId: injuryId,
        ipAddress: '192.168.1.100',
        metadata: { injury_type: 'ACL Tear', severity: 'moderate' },
      },
    ],
    skipDuplicates: true,
  });
  console.log('✅ Audit logs created');

  console.log('\n🎉 Seeding completed successfully!');
  console.log('\n📋 Test Credentials:');
  console.log('  Athlete : marcus.johnson@athlete.arip   (Google ID: google_athlete_001)');
  console.log('  Doctor  : dr.amanda.ross@hospital.arip  (Google ID: google_doctor_001)');
  console.log('  Coach   : coach.mike.torres@team.arip   (Google ID: google_coach_001)');
}

main()
  .catch((e) => {
    console.error('❌ Seed failed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
