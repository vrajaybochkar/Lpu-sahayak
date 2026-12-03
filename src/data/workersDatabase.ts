import { StaffRole, StaffWorkerRecord, TaskItem, WorkerGender } from '../types/sahayak';

interface SeedWorkerInput {
  uid: string;
  name: string;
  gender: WorkerGender;
  role: StaffRole;
  assignedZone: string;
  shiftTime: string;
  attendancePercent: number;
  paidLeaves: number;
  sickLeaves: number;
  baseSalary: number;
  overtimePay: number;
  festivalBonus: number;
  supervisor: string;
  buddyName: string;
}

function buildRoleTasks(uid: string, role: StaffRole, assignedZone: string): TaskItem[] {
  const zoneShort = assignedZone.split('·')[0].trim();

  if (role === 'Security Guard') {
    return [
      {
        id: `${uid}-t1`,
        code: `${zoneShort.toUpperCase()} GATE`,
        title: `${assignedZone} · Entry & ID Verification`,
        desc: 'Scan perimeter NFC tag and log morning visitor/student pass check.',
        tagScanned: false,
        photoProof: false,
        needsTag: true,
        needsPhoto: true,
        done: false,
        btn: 'Confirm Gate Check',
      },
      {
        id: `${uid}-t2`,
        code: 'PATROL LOG',
        title: `${zoneShort} Perimeter & CCTV Check`,
        desc: 'Verify barrier lock, emergency exit clearance, and patrol NFC checkpoint.',
        tagScanned: false,
        photoProof: false,
        needsTag: true,
        needsPhoto: true,
        done: false,
        btn: 'Mark Patrol Complete',
      },
      {
        id: `${uid}-t3`,
        code: 'BRIEFING',
        title: 'Shift Handover & Radio Sync',
        desc: 'Walkie-talkie channel test and key register verification completed.',
        tagScanned: true,
        photoProof: true,
        needsTag: true,
        needsPhoto: false,
        done: true,
        btn: 'Completed',
      },
    ];
  }

  if (role === 'Housekeeping') {
    return [
      {
        id: `${uid}-t1`,
        code: `${zoneShort.toUpperCase()} BAY A`,
        title: `${assignedZone} · Floor & Room Sanitization`,
        desc: 'Scan zone NFC tag and attach clean floor/room photo proof.',
        tagScanned: false,
        photoProof: false,
        needsTag: true,
        needsPhoto: true,
        done: false,
        btn: 'Mark Area Clean',
      },
      {
        id: `${uid}-t2`,
        code: 'WASHROOM',
        title: `${zoneShort} · Washroom Hygiene & Refill`,
        desc: 'Scan washroom NFC tag after soap refill & dry-mop check.',
        tagScanned: false,
        photoProof: false,
        needsTag: true,
        needsPhoto: true,
        done: false,
        btn: 'Mark Washroom Clean',
      },
      {
        id: `${uid}-t3`,
        code: 'CORRIDOR',
        title: `${zoneShort} · Morning Sweep & Bin Clearance`,
        desc: 'Early shift waste segregation and disinfectant wipe completed.',
        tagScanned: true,
        photoProof: true,
        needsTag: true,
        needsPhoto: false,
        done: true,
        btn: 'Completed',
      },
    ];
  }

  if (role === 'Mess Chef') {
    return [
      {
        id: `${uid}-t1`,
        code: 'KITCHEN HYGIENE',
        title: `${assignedZone} · Prep Counter & Temperature Check`,
        desc: 'Scan kitchen NFC tag and upload clean cooking station photo.',
        tagScanned: false,
        photoProof: false,
        needsTag: true,
        needsPhoto: true,
        done: false,
        btn: 'Confirm Prep Ready',
      },
      {
        id: `${uid}-t2`,
        code: 'MEAL QUALITY',
        title: `${zoneShort} · Mid-Shift Meal Sample & Ration Log`,
        desc: 'Verify food tasting sample, LPG pressure check, and hygiene tag.',
        tagScanned: false,
        photoProof: false,
        needsTag: true,
        needsPhoto: true,
        done: false,
        btn: 'Log Meal Quality',
      },
      {
        id: `${uid}-t3`,
        code: 'MORNING PREP',
        title: `${zoneShort} · Breakfast Dispatch`,
        desc: 'Morning steam boilers & rotimatic line sanitized on schedule.',
        tagScanned: true,
        photoProof: true,
        needsTag: true,
        needsPhoto: false,
        done: true,
        btn: 'Completed',
      },
    ];
  }

  if (role === 'Mess Helper') {
    return [
      {
        id: `${uid}-t1`,
        code: 'SERVING LINE',
        title: `${assignedZone} · Serving Counter & Tray Setup`,
        desc: 'Scan dining hall NFC tag and confirm sanitized steel trays.',
        tagScanned: false,
        photoProof: false,
        needsTag: true,
        needsPhoto: true,
        done: false,
        btn: 'Confirm Counter Ready',
      },
      {
        id: `${uid}-t2`,
        code: 'DISHWASH BAY',
        title: `${zoneShort} · Hot-Water Utensil Sterilization`,
        desc: 'Scan dishwash bay NFC tag after lunch plate clearance.',
        tagScanned: false,
        photoProof: false,
        needsTag: true,
        needsPhoto: true,
        done: false,
        btn: 'Mark Bay Clear',
      },
      {
        id: `${uid}-t3`,
        code: 'WATER COOLER',
        title: `${zoneShort} · RO Water Point Wipe-Down`,
        desc: 'Drinking water station cleaned and floor mat replaced.',
        tagScanned: true,
        photoProof: true,
        needsTag: true,
        needsPhoto: false,
        done: true,
        btn: 'Completed',
      },
    ];
  }

  // Maintenance
  return [
    {
      id: `${uid}-t1`,
      code: 'PANEL CHECK',
      title: `${assignedZone} · Equipment & Safety Audit`,
      desc: 'Scan utility NFC tag and upload panel/valve inspection photo.',
      tagScanned: false,
      photoProof: false,
      needsTag: true,
      needsPhoto: true,
      done: false,
      btn: 'Confirm Audit Done',
    },
    {
      id: `${uid}-t2`,
      code: 'WORK ORDER',
      title: `${zoneShort} · Scheduled Fixture Repair`,
      desc: 'Scan room/junction NFC tag after testing voltage & water pressure.',
      tagScanned: false,
      photoProof: false,
      needsTag: true,
      needsPhoto: true,
      done: false,
      btn: 'Close Work Order',
    },
    {
      id: `${uid}-t3`,
      code: 'TOOLKIT LOG',
      title: `${zoneShort} · Morning Meter Reading`,
      desc: 'Daily power & water gauge reading recorded with supervisor.',
      tagScanned: true,
      photoProof: true,
      needsTag: true,
      needsPhoto: false,
      done: true,
      btn: 'Completed',
    },
  ];
}

const RAW_STAFF_SEEDS: SeedWorkerInput[] = [
  // SECURITY GUARDS (24 workers: 14 Male, 10 Female)
  { uid: 'LPU-SG-101', name: 'Balwinder Singh', gender: 'male', role: 'Security Guard', assignedZone: 'Main Gate 1', shiftTime: '06:00 AM – 02:00 PM IST', attendancePercent: 96.4, paidLeaves: 5, sickLeaves: 4, baseSalary: 19800, overtimePay: 1800, festivalBonus: 5000, supervisor: 'Col. R.S. Grewal', buddyName: 'Harbans Lal' },
  { uid: 'LPU-SG-102', name: 'Harbans Lal', gender: 'male', role: 'Security Guard', assignedZone: 'Main Gate 2 (Law Gate)', shiftTime: '06:00 AM – 02:00 PM IST', attendancePercent: 94.2, paidLeaves: 6, sickLeaves: 3, baseSalary: 19500, overtimePay: 1400, festivalBonus: 4800, supervisor: 'Col. R.S. Grewal', buddyName: 'Balwinder Singh' },
  { uid: 'LPU-SG-103', name: 'Gurpreet Kaur', gender: 'female', role: 'Security Guard', assignedZone: 'GH-1 Main Entrance', shiftTime: '07:00 AM – 03:00 PM IST', attendancePercent: 97.5, paidLeaves: 6, sickLeaves: 4, baseSalary: 19600, overtimePay: 1500, festivalBonus: 5000, supervisor: 'Insp. Meenakshi Gill', buddyName: 'Simranjit Kaur' },
  { uid: 'LPU-SG-104', name: 'Sukhdev Singh', gender: 'male', role: 'Security Guard', assignedZone: 'Block 13 VIP Lobby', shiftTime: '07:00 AM – 03:00 PM IST', attendancePercent: 95.8, paidLeaves: 4, sickLeaves: 4, baseSalary: 20200, overtimePay: 2100, festivalBonus: 5000, supervisor: 'Col. R.S. Grewal', buddyName: 'Manpreet Singh' },
  { uid: 'LPU-SG-105', name: 'Simranjit Kaur', gender: 'female', role: 'Security Guard', assignedZone: 'GH-3 Hostel Gate', shiftTime: '07:00 AM – 03:00 PM IST', attendancePercent: 93.8, paidLeaves: 5, sickLeaves: 4, baseSalary: 19200, overtimePay: 1200, festivalBonus: 4500, supervisor: 'Insp. Meenakshi Gill', buddyName: 'Gurpreet Kaur' },
  { uid: 'LPU-SG-106', name: 'Manpreet Singh', gender: 'male', role: 'Security Guard', assignedZone: 'Block 32 Academic Square', shiftTime: '08:00 AM – 04:00 PM IST', attendancePercent: 92.6, paidLeaves: 5, sickLeaves: 3, baseSalary: 19400, overtimePay: 1650, festivalBonus: 4500, supervisor: 'Capt. Ajay Rana', buddyName: 'Sukhdev Singh' },
  { uid: 'LPU-SG-107', name: 'Vikramjit Gill', gender: 'male', role: 'Security Guard', assignedZone: 'Uni Hospital Entrance', shiftTime: '06:00 AM – 02:00 PM IST', attendancePercent: 95.0, paidLeaves: 6, sickLeaves: 4, baseSalary: 19700, overtimePay: 1350, festivalBonus: 4800, supervisor: 'Capt. Ajay Rana', buddyName: 'Satnam Singh' },
  { uid: 'LPU-SG-108', name: 'Rajwinder Kaur', gender: 'female', role: 'Security Guard', assignedZone: 'GH-2 Reception Post', shiftTime: '08:00 AM – 04:00 PM IST', attendancePercent: 96.1, paidLeaves: 6, sickLeaves: 4, baseSalary: 19400, overtimePay: 1450, festivalBonus: 4800, supervisor: 'Insp. Meenakshi Gill', buddyName: 'Kulwinder Kaur' },
  { uid: 'LPU-SG-109', name: 'Satnam Singh', gender: 'male', role: 'Security Guard', assignedZone: 'BH-1 Gate & Parking', shiftTime: '02:00 PM – 10:00 PM IST', attendancePercent: 91.5, paidLeaves: 4, sickLeaves: 3, baseSalary: 19500, overtimePay: 1900, festivalBonus: 4500, supervisor: 'Col. R.S. Grewal', buddyName: 'Vikramjit Gill' },
  { uid: 'LPU-SG-110', name: 'Kulwinder Kaur', gender: 'female', role: 'Security Guard', assignedZone: 'Block 29 Central Library', shiftTime: '08:00 AM – 04:00 PM IST', attendancePercent: 94.9, paidLeaves: 5, sickLeaves: 4, baseSalary: 19300, overtimePay: 1300, festivalBonus: 4600, supervisor: 'Insp. Meenakshi Gill', buddyName: 'Rajwinder Kaur' },
  { uid: 'LPU-SG-111', name: 'Gurmail Singh', gender: 'male', role: 'Security Guard', assignedZone: 'Shanti Devi Auditorium', shiftTime: '07:00 AM – 03:00 PM IST', attendancePercent: 96.8, paidLeaves: 6, sickLeaves: 4, baseSalary: 20100, overtimePay: 1750, festivalBonus: 5000, supervisor: 'Capt. Ajay Rana', buddyName: 'Jaswinder Singh' },
  { uid: 'LPU-SG-112', name: 'Manjit Kaur', gender: 'female', role: 'Security Guard', assignedZone: 'GH-4 Security Desk', shiftTime: '02:00 PM – 10:00 PM IST', attendancePercent: 93.2, paidLeaves: 5, sickLeaves: 3, baseSalary: 19200, overtimePay: 1400, festivalBonus: 4500, supervisor: 'Insp. Meenakshi Gill', buddyName: 'Paramjit Kaur' },
  { uid: 'LPU-SG-113', name: 'Jaswinder Singh', gender: 'male', role: 'Security Guard', assignedZone: 'BH-4 Gate & Cycle Stand', shiftTime: '06:00 AM – 02:00 PM IST', attendancePercent: 94.5, paidLeaves: 5, sickLeaves: 4, baseSalary: 19600, overtimePay: 1500, festivalBonus: 4700, supervisor: 'Col. R.S. Grewal', buddyName: 'Gurmail Singh' },
  { uid: 'LPU-SG-114', name: 'Paramjit Kaur', gender: 'female', role: 'Security Guard', assignedZone: 'Uni Mall Entry Screening', shiftTime: '09:00 AM – 05:00 PM IST', attendancePercent: 95.4, paidLeaves: 6, sickLeaves: 4, baseSalary: 19500, overtimePay: 1250, festivalBonus: 4800, supervisor: 'Insp. Meenakshi Gill', buddyName: 'Manjit Kaur' },
  { uid: 'LPU-SG-115', name: 'Parminder Singh', gender: 'male', role: 'Security Guard', assignedZone: 'Block 34 Engineering Wing', shiftTime: '07:00 AM – 03:00 PM IST', attendancePercent: 92.0, paidLeaves: 4, sickLeaves: 4, baseSalary: 19400, overtimePay: 1600, festivalBonus: 4500, supervisor: 'Capt. Ajay Rana', buddyName: 'Lakhwinder Singh' },
  { uid: 'LPU-SG-116', name: 'Sukhwinder Kaur', gender: 'female', role: 'Security Guard', assignedZone: 'GH-5 Hostel Entrance', shiftTime: '06:00 AM – 02:00 PM IST', attendancePercent: 96.0, paidLeaves: 6, sickLeaves: 4, baseSalary: 19500, overtimePay: 1350, festivalBonus: 4800, supervisor: 'Insp. Meenakshi Gill', buddyName: 'Jaspreet Kaur' },
  { uid: 'LPU-SG-117', name: 'Lakhwinder Singh', gender: 'male', role: 'Security Guard', assignedZone: 'Baldev Raj Unipolis Gate', shiftTime: '02:00 PM – 10:00 PM IST', attendancePercent: 93.4, paidLeaves: 5, sickLeaves: 3, baseSalary: 19700, overtimePay: 1850, festivalBonus: 4700, supervisor: 'Col. R.S. Grewal', buddyName: 'Parminder Singh' },
  { uid: 'LPU-SG-118', name: 'Jaspreet Kaur', gender: 'female', role: 'Security Guard', assignedZone: 'Block 14 Examination Wing', shiftTime: '08:00 AM – 04:00 PM IST', attendancePercent: 97.0, paidLeaves: 6, sickLeaves: 4, baseSalary: 19800, overtimePay: 1550, festivalBonus: 5000, supervisor: 'Insp. Meenakshi Gill', buddyName: 'Sukhwinder Kaur' },
  { uid: 'LPU-SG-119', name: 'Amarjit Singh', gender: 'male', role: 'Security Guard', assignedZone: 'BH-6 Mega Hostel Gate', shiftTime: '06:00 AM – 02:00 PM IST', attendancePercent: 94.1, paidLeaves: 5, sickLeaves: 4, baseSalary: 19500, overtimePay: 1450, festivalBonus: 4600, supervisor: 'Capt. Ajay Rana', buddyName: 'Karamjit Dhillon' },
  { uid: 'LPU-SG-120', name: 'Navjot Kaur', gender: 'female', role: 'Security Guard', assignedZone: 'Block 15 Admin Reception', shiftTime: '08:00 AM – 04:00 PM IST', attendancePercent: 95.6, paidLeaves: 6, sickLeaves: 3, baseSalary: 19600, overtimePay: 1200, festivalBonus: 4800, supervisor: 'Insp. Meenakshi Gill', buddyName: 'Harpreet Kaur' },
  { uid: 'LPU-SG-121', name: 'Karamjit Dhillon', gender: 'male', role: 'Security Guard', assignedZone: 'Sports Stadium Gate', shiftTime: '07:00 AM – 03:00 PM IST', attendancePercent: 92.8, paidLeaves: 5, sickLeaves: 4, baseSalary: 19300, overtimePay: 1700, festivalBonus: 4500, supervisor: 'Col. R.S. Grewal', buddyName: 'Amarjit Singh' },
  { uid: 'LPU-SG-122', name: 'Harpreet Kaur', gender: 'female', role: 'Security Guard', assignedZone: 'GH-6 Main Desk', shiftTime: '07:00 AM – 03:00 PM IST', attendancePercent: 94.7, paidLeaves: 5, sickLeaves: 4, baseSalary: 19400, overtimePay: 1350, festivalBonus: 4700, supervisor: 'Insp. Meenakshi Gill', buddyName: 'Navjot Kaur' },
  { uid: 'LPU-SG-123', name: 'Daljit Singh', gender: 'male', role: 'Security Guard', assignedZone: 'Main Gate 1 · Vehicle Lane', shiftTime: '02:00 PM – 10:00 PM IST', attendancePercent: 95.2, paidLeaves: 6, sickLeaves: 3, baseSalary: 19900, overtimePay: 1950, festivalBonus: 4900, supervisor: 'Col. R.S. Grewal', buddyName: 'Gurdeep Randhawa' },
  { uid: 'LPU-SG-124', name: 'Gurdeep Randhawa', gender: 'male', role: 'Security Guard', assignedZone: 'Block 13 VIP Parking', shiftTime: '07:00 AM – 03:00 PM IST', attendancePercent: 96.3, paidLeaves: 6, sickLeaves: 4, baseSalary: 20000, overtimePay: 1800, festivalBonus: 5000, supervisor: 'Capt. Ajay Rana', buddyName: 'Daljit Singh' },

  // HOUSEKEEPING (30 workers: 12 Male, 18 Female)
  { uid: 'LPU-HK-125', name: 'Sunita Devi', gender: 'female', role: 'Housekeeping', assignedZone: 'BH-4 Wing A · Rooms 201–208', shiftTime: '07:00 AM – 03:00 PM IST', attendancePercent: 95.6, paidLeaves: 6, sickLeaves: 4, baseSalary: 18500, overtimePay: 1200, festivalBonus: 4500, supervisor: 'Harjinder Singh', buddyName: 'Kamlesh Kaur' },
  { uid: 'LPU-HK-126', name: 'Kamlesh Kaur', gender: 'female', role: 'Housekeeping', assignedZone: 'BH-4 Wing B · Rooms 209–216', shiftTime: '07:00 AM – 03:00 PM IST', attendancePercent: 94.8, paidLeaves: 5, sickLeaves: 4, baseSalary: 18500, overtimePay: 1350, festivalBonus: 4500, supervisor: 'Harjinder Singh', buddyName: 'Sunita Devi' },
  { uid: 'LPU-HK-127', name: 'Rajesh Kumar', gender: 'male', role: 'Housekeeping', assignedZone: 'Block 13 Chancellor Wing', shiftTime: '06:30 AM – 02:30 PM IST', attendancePercent: 96.2, paidLeaves: 6, sickLeaves: 4, baseSalary: 18800, overtimePay: 1500, festivalBonus: 4600, supervisor: 'Harjinder Singh', buddyName: 'Rameshwar Prasad' },
  { uid: 'LPU-HK-128', name: 'Kavita Sharma', gender: 'female', role: 'Housekeeping', assignedZone: 'Block 29 Central Library', shiftTime: '07:00 AM – 03:00 PM IST', attendancePercent: 97.1, paidLeaves: 6, sickLeaves: 4, baseSalary: 18600, overtimePay: 1100, festivalBonus: 4700, supervisor: 'Seema Thakur', buddyName: 'Meena Kumari' },
  { uid: 'LPU-HK-129', name: 'Meena Kumari', gender: 'female', role: 'Housekeeping', assignedZone: 'GH-3 Corridor · 2nd Floor', shiftTime: '07:00 AM – 03:00 PM IST', attendancePercent: 93.5, paidLeaves: 5, sickLeaves: 3, baseSalary: 18400, overtimePay: 1250, festivalBonus: 4400, supervisor: 'Seema Thakur', buddyName: 'Kavita Sharma' },
  { uid: 'LPU-HK-130', name: 'Rameshwar Prasad', gender: 'male', role: 'Housekeeping', assignedZone: 'Block 32 Lecture Halls', shiftTime: '06:30 AM – 02:30 PM IST', attendancePercent: 92.4, paidLeaves: 4, sickLeaves: 4, baseSalary: 18500, overtimePay: 1450, festivalBonus: 4400, supervisor: 'Harjinder Singh', buddyName: 'Rajesh Kumar' },
  { uid: 'LPU-HK-131', name: 'Rekha Rani', gender: 'female', role: 'Housekeeping', assignedZone: 'Uni Hospital OPD & Wards', shiftTime: '07:00 AM – 03:00 PM IST', attendancePercent: 96.7, paidLeaves: 6, sickLeaves: 4, baseSalary: 18900, overtimePay: 1600, festivalBonus: 4800, supervisor: 'Seema Thakur', buddyName: 'Asha Rani' },
  { uid: 'LPU-HK-132', name: 'Asha Rani', gender: 'female', role: 'Housekeeping', assignedZone: 'Uni Hospital Lab Corridor', shiftTime: '07:00 AM – 03:00 PM IST', attendancePercent: 94.0, paidLeaves: 5, sickLeaves: 4, baseSalary: 18500, overtimePay: 1200, festivalBonus: 4500, supervisor: 'Seema Thakur', buddyName: 'Rekha Rani' },
  { uid: 'LPU-HK-133', name: 'Mohan Lal', gender: 'male', role: 'Housekeeping', assignedZone: 'BH-2 Wing A · Ground Floor', shiftTime: '07:00 AM – 03:00 PM IST', attendancePercent: 91.8, paidLeaves: 4, sickLeaves: 3, baseSalary: 18300, overtimePay: 1300, festivalBonus: 4300, supervisor: 'Harjinder Singh', buddyName: 'Tarsem Lal' },
  { uid: 'LPU-HK-134', name: 'Savitri Devi', gender: 'female', role: 'Housekeeping', assignedZone: 'GH-1 Wing B · Rooms 101–112', shiftTime: '07:00 AM – 03:00 PM IST', attendancePercent: 95.3, paidLeaves: 6, sickLeaves: 4, baseSalary: 18500, overtimePay: 1150, festivalBonus: 4500, supervisor: 'Seema Thakur', buddyName: 'Poonam Devi' },
  { uid: 'LPU-HK-135', name: 'Poonam Devi', gender: 'female', role: 'Housekeeping', assignedZone: 'GH-2 Study Hall & Lobby', shiftTime: '08:00 AM – 04:00 PM IST', attendancePercent: 94.4, paidLeaves: 5, sickLeaves: 4, baseSalary: 18400, overtimePay: 1250, festivalBonus: 4500, supervisor: 'Seema Thakur', buddyName: 'Savitri Devi' },
  { uid: 'LPU-HK-136', name: 'Tarsem Lal', gender: 'male', role: 'Housekeeping', assignedZone: 'Uni Mall Atrium & Escalator', shiftTime: '08:00 AM – 04:00 PM IST', attendancePercent: 93.1, paidLeaves: 5, sickLeaves: 3, baseSalary: 18600, overtimePay: 1500, festivalBonus: 4500, supervisor: 'Harjinder Singh', buddyName: 'Mohan Lal' },
  { uid: 'LPU-HK-137', name: 'Seema Rani', gender: 'female', role: 'Housekeeping', assignedZone: 'Block 34 Engineering Labs', shiftTime: '07:00 AM – 03:00 PM IST', attendancePercent: 95.9, paidLeaves: 6, sickLeaves: 4, baseSalary: 18600, overtimePay: 1200, festivalBonus: 4600, supervisor: 'Seema Thakur', buddyName: 'Bimla Devi' },
  { uid: 'LPU-HK-138', name: 'Bimla Devi', gender: 'female', role: 'Housekeeping', assignedZone: 'Block 34 Faculty Lounges', shiftTime: '07:00 AM – 03:00 PM IST', attendancePercent: 94.2, paidLeaves: 5, sickLeaves: 4, baseSalary: 18500, overtimePay: 1100, festivalBonus: 4500, supervisor: 'Seema Thakur', buddyName: 'Seema Rani' },
  { uid: 'LPU-HK-139', name: 'Mukesh Paswan', gender: 'male', role: 'Housekeeping', assignedZone: 'BH-6 Mega Hostel Lobby', shiftTime: '06:30 AM – 02:30 PM IST', attendancePercent: 92.9, paidLeaves: 5, sickLeaves: 3, baseSalary: 18500, overtimePay: 1400, festivalBonus: 4400, supervisor: 'Harjinder Singh', buddyName: 'Santosh Yadav' },
  { uid: 'LPU-HK-140', name: 'Anita Sharma', gender: 'female', role: 'Housekeeping', assignedZone: 'Shanti Devi Auditorium Foyer', shiftTime: '07:00 AM – 03:00 PM IST', attendancePercent: 96.5, paidLeaves: 6, sickLeaves: 4, baseSalary: 18700, overtimePay: 1500, festivalBonus: 4700, supervisor: 'Seema Thakur', buddyName: 'Geeta Devi' },
  { uid: 'LPU-HK-141', name: 'Geeta Devi', gender: 'female', role: 'Housekeeping', assignedZone: 'Block 14 Examination Rooms', shiftTime: '07:00 AM – 03:00 PM IST', attendancePercent: 95.0, paidLeaves: 6, sickLeaves: 4, baseSalary: 18500, overtimePay: 1200, festivalBonus: 4500, supervisor: 'Seema Thakur', buddyName: 'Anita Sharma' },
  { uid: 'LPU-HK-142', name: 'Santosh Yadav', gender: 'male', role: 'Housekeeping', assignedZone: 'Baldev Raj Unipolis Arena', shiftTime: '02:00 PM – 10:00 PM IST', attendancePercent: 93.7, paidLeaves: 5, sickLeaves: 4, baseSalary: 18700, overtimePay: 1650, festivalBonus: 4600, supervisor: 'Harjinder Singh', buddyName: 'Mukesh Paswan' },
  { uid: 'LPU-HK-143', name: 'Saroj Bala', gender: 'female', role: 'Housekeeping', assignedZone: 'GH-4 Wing C · 3rd Floor', shiftTime: '07:00 AM – 03:00 PM IST', attendancePercent: 94.6, paidLeaves: 5, sickLeaves: 4, baseSalary: 18400, overtimePay: 1150, festivalBonus: 4500, supervisor: 'Seema Thakur', buddyName: 'Usha Devi' },
  { uid: 'LPU-HK-144', name: 'Usha Devi', gender: 'female', role: 'Housekeeping', assignedZone: 'GH-4 Washroom & Laundry Bay', shiftTime: '07:00 AM – 03:00 PM IST', attendancePercent: 93.9, paidLeaves: 5, sickLeaves: 3, baseSalary: 18400, overtimePay: 1200, festivalBonus: 4500, supervisor: 'Seema Thakur', buddyName: 'Saroj Bala' },
  { uid: 'LPU-HK-145', name: 'Krishan Lal', gender: 'male', role: 'Housekeeping', assignedZone: 'BH-1 Wing C · Rooms 301–312', shiftTime: '07:00 AM – 03:00 PM IST', attendancePercent: 92.2, paidLeaves: 4, sickLeaves: 4, baseSalary: 18400, overtimePay: 1350, festivalBonus: 4400, supervisor: 'Harjinder Singh', buddyName: 'Sohan Lal' },
  { uid: 'LPU-HK-146', name: 'Neelam Kumari', gender: 'female', role: 'Housekeeping', assignedZone: 'Block 15 Admin Offices', shiftTime: '06:30 AM – 02:30 PM IST', attendancePercent: 96.8, paidLeaves: 6, sickLeaves: 4, baseSalary: 18800, overtimePay: 1400, festivalBonus: 4800, supervisor: 'Seema Thakur', buddyName: 'Kiran Bala' },
  { uid: 'LPU-HK-147', name: 'Kiran Bala', gender: 'female', role: 'Housekeeping', assignedZone: 'Block 13 Seminar Halls', shiftTime: '07:00 AM – 03:00 PM IST', attendancePercent: 95.1, paidLeaves: 6, sickLeaves: 4, baseSalary: 18600, overtimePay: 1250, festivalBonus: 4600, supervisor: 'Seema Thakur', buddyName: 'Neelam Kumari' },
  { uid: 'LPU-HK-148', name: 'Sohan Lal', gender: 'male', role: 'Housekeeping', assignedZone: 'BH-3 Ground & Gym Hall', shiftTime: '07:00 AM – 03:00 PM IST', attendancePercent: 93.0, paidLeaves: 5, sickLeaves: 3, baseSalary: 18400, overtimePay: 1300, festivalBonus: 4400, supervisor: 'Harjinder Singh', buddyName: 'Krishan Lal' },
  { uid: 'LPU-HK-149', name: 'Pushpa Devi', gender: 'female', role: 'Housekeeping', assignedZone: 'GH-5 Common Room & Gym', shiftTime: '08:00 AM – 04:00 PM IST', attendancePercent: 94.3, paidLeaves: 5, sickLeaves: 4, baseSalary: 18400, overtimePay: 1150, festivalBonus: 4500, supervisor: 'Seema Thakur', buddyName: 'Rita Sharma' },
  { uid: 'LPU-HK-150', name: 'Rita Sharma', gender: 'female', role: 'Housekeeping', assignedZone: 'Block 28 Design Studios', shiftTime: '07:00 AM – 03:00 PM IST', attendancePercent: 95.7, paidLeaves: 6, sickLeaves: 4, baseSalary: 18600, overtimePay: 1300, festivalBonus: 4600, supervisor: 'Seema Thakur', buddyName: 'Pushpa Devi' },
  { uid: 'LPU-HK-151', name: 'Prem Chand', gender: 'male', role: 'Housekeeping', assignedZone: 'Block 26 Agriculture Labs', shiftTime: '07:00 AM – 03:00 PM IST', attendancePercent: 91.9, paidLeaves: 4, sickLeaves: 4, baseSalary: 18300, overtimePay: 1250, festivalBonus: 4300, supervisor: 'Harjinder Singh', buddyName: 'Subhash Chand' },
  { uid: 'LPU-HK-152', name: 'Babita Rani', gender: 'female', role: 'Housekeeping', assignedZone: 'GH-6 Wing A · 1st Floor', shiftTime: '07:00 AM – 03:00 PM IST', attendancePercent: 94.9, paidLeaves: 5, sickLeaves: 4, baseSalary: 18500, overtimePay: 1200, festivalBonus: 4500, supervisor: 'Seema Thakur', buddyName: 'Lalita Devi' },
  { uid: 'LPU-HK-153', name: 'Subhash Chand', gender: 'male', role: 'Housekeeping', assignedZone: 'Block 38 Placement Cell', shiftTime: '07:00 AM – 03:00 PM IST', attendancePercent: 95.5, paidLeaves: 6, sickLeaves: 4, baseSalary: 18700, overtimePay: 1450, festivalBonus: 4700, supervisor: 'Harjinder Singh', buddyName: 'Prem Chand' },
  { uid: 'LPU-HK-154', name: 'Lalita Devi', gender: 'female', role: 'Housekeeping', assignedZone: 'Uni Hospital Maternity Wing', shiftTime: '07:00 AM – 03:00 PM IST', attendancePercent: 96.0, paidLeaves: 6, sickLeaves: 4, baseSalary: 18700, overtimePay: 1350, festivalBonus: 4700, supervisor: 'Seema Thakur', buddyName: 'Babita Rani' },

  // MESS CHEFS (20 workers: 12 Male, 8 Female)
  { uid: 'LPU-MC-155', name: 'Prakash Tiwari', gender: 'male', role: 'Mess Chef', assignedZone: 'Central Mess Kitchen 1', shiftTime: '05:30 AM – 01:30 PM IST', attendancePercent: 97.2, paidLeaves: 6, sickLeaves: 4, baseSalary: 23500, overtimePay: 2200, festivalBonus: 5500, supervisor: 'Chef Narinder Rana', buddyName: 'Devinder Thakur' },
  { uid: 'LPU-MC-156', name: 'Devinder Thakur', gender: 'male', role: 'Mess Chef', assignedZone: 'BH-4 Hostel Mess Kitchen', shiftTime: '05:30 AM – 01:30 PM IST', attendancePercent: 96.0, paidLeaves: 5, sickLeaves: 4, baseSalary: 23200, overtimePay: 2000, festivalBonus: 5500, supervisor: 'Chef Narinder Rana', buddyName: 'Prakash Tiwari' },
  { uid: 'LPU-MC-157', name: 'Amandeep Kaur', gender: 'female', role: 'Mess Chef', assignedZone: 'GH-2 Dining Kitchen', shiftTime: '06:00 AM – 02:00 PM IST', attendancePercent: 96.8, paidLeaves: 6, sickLeaves: 4, baseSalary: 23000, overtimePay: 1850, festivalBonus: 5500, supervisor: 'Chef Narinder Rana', buddyName: 'Kamaljit Kaur' },
  { uid: 'LPU-MC-158', name: 'Kamaljit Kaur', gender: 'female', role: 'Mess Chef', assignedZone: 'GH-3 Roti & Dal Station', shiftTime: '06:00 AM – 02:00 PM IST', attendancePercent: 95.4, paidLeaves: 5, sickLeaves: 4, baseSalary: 22800, overtimePay: 1750, festivalBonus: 5200, supervisor: 'Chef Narinder Rana', buddyName: 'Amandeep Kaur' },
  { uid: 'LPU-MC-159', name: 'Manoj Chauhan', gender: 'male', role: 'Mess Chef', assignedZone: 'BH-6 Mega Mess Tandoor', shiftTime: '05:30 AM – 01:30 PM IST', attendancePercent: 94.5, paidLeaves: 5, sickLeaves: 3, baseSalary: 23400, overtimePay: 2100, festivalBonus: 5400, supervisor: 'Chef Narinder Rana', buddyName: 'Rajinder Chauhan' },
  { uid: 'LPU-MC-160', name: 'Rajinder Chauhan', gender: 'male', role: 'Mess Chef', assignedZone: 'Staff Canteen Block 1', shiftTime: '07:00 AM – 03:00 PM IST', attendancePercent: 95.8, paidLeaves: 6, sickLeaves: 4, baseSalary: 23000, overtimePay: 1650, festivalBonus: 5300, supervisor: 'Chef Narinder Rana', buddyName: 'Manoj Chauhan' },
  { uid: 'LPU-MC-161', name: 'Baljit Kaur', gender: 'female', role: 'Mess Chef', assignedZone: 'GH-1 North Indian Kitchen', shiftTime: '06:00 AM – 02:00 PM IST', attendancePercent: 96.1, paidLeaves: 6, sickLeaves: 4, baseSalary: 22900, overtimePay: 1800, festivalBonus: 5300, supervisor: 'Chef Narinder Rana', buddyName: 'Taranjit Kaur' },
  { uid: 'LPU-MC-162', name: 'Dinesh Thakur', gender: 'male', role: 'Mess Chef', assignedZone: 'Uni Food Court Block 15', shiftTime: '08:00 AM – 04:00 PM IST', attendancePercent: 93.7, paidLeaves: 4, sickLeaves: 4, baseSalary: 23100, overtimePay: 1950, festivalBonus: 5200, supervisor: 'Chef Narinder Rana', buddyName: 'Yogesh Sharma' },
  { uid: 'LPU-MC-163', name: 'Taranjit Kaur', gender: 'female', role: 'Mess Chef', assignedZone: 'GH-4 Dining Hall Kitchen', shiftTime: '06:00 AM – 02:00 PM IST', attendancePercent: 94.9, paidLeaves: 5, sickLeaves: 4, baseSalary: 22800, overtimePay: 1700, festivalBonus: 5200, supervisor: 'Chef Narinder Rana', buddyName: 'Baljit Kaur' },
  { uid: 'LPU-MC-164', name: 'Yogesh Sharma', gender: 'male', role: 'Mess Chef', assignedZone: 'Central Mess South Wing', shiftTime: '01:00 PM – 09:00 PM IST', attendancePercent: 95.2, paidLeaves: 6, sickLeaves: 3, baseSalary: 23300, overtimePay: 2050, festivalBonus: 5400, supervisor: 'Chef Narinder Rana', buddyName: 'Dinesh Thakur' },
  { uid: 'LPU-MC-165', name: 'Narinder Kaur', gender: 'female', role: 'Mess Chef', assignedZone: 'Uni Hospital Diet Kitchen', shiftTime: '06:00 AM – 02:00 PM IST', attendancePercent: 97.4, paidLeaves: 6, sickLeaves: 4, baseSalary: 23500, overtimePay: 1900, festivalBonus: 5600, supervisor: 'Chef Narinder Rana', buddyName: 'Satwinder Kaur' },
  { uid: 'LPU-MC-166', name: 'Deepak Verma', gender: 'male', role: 'Mess Chef', assignedZone: 'BH-1 Hostel Mess Kitchen', shiftTime: '05:30 AM – 01:30 PM IST', attendancePercent: 93.3, paidLeaves: 5, sickLeaves: 4, baseSalary: 22900, overtimePay: 1850, festivalBonus: 5100, supervisor: 'Chef Narinder Rana', buddyName: 'Vinod Kumar' },
  { uid: 'LPU-MC-167', name: 'Satwinder Kaur', gender: 'female', role: 'Mess Chef', assignedZone: 'GH-5 Breakfast Counter', shiftTime: '05:30 AM – 01:30 PM IST', attendancePercent: 95.6, paidLeaves: 6, sickLeaves: 4, baseSalary: 22800, overtimePay: 1750, festivalBonus: 5200, supervisor: 'Chef Narinder Rana', buddyName: 'Narinder Kaur' },
  { uid: 'LPU-MC-168', name: 'Vinod Kumar', gender: 'male', role: 'Mess Chef', assignedZone: 'BH-2 Mess Steam Kitchen', shiftTime: '01:00 PM – 09:00 PM IST', attendancePercent: 94.0, paidLeaves: 5, sickLeaves: 3, baseSalary: 23000, overtimePay: 1900, festivalBonus: 5200, supervisor: 'Chef Narinder Rana', buddyName: 'Deepak Verma' },
  { uid: 'LPU-MC-169', name: 'Rakesh Kumar', gender: 'male', role: 'Mess Chef', assignedZone: 'BH-3 Hostel Kitchen', shiftTime: '06:00 AM – 02:00 PM IST', attendancePercent: 92.8, paidLeaves: 4, sickLeaves: 4, baseSalary: 22700, overtimePay: 1800, festivalBonus: 5000, supervisor: 'Chef Narinder Rana', buddyName: 'Anil Kumar' },
  { uid: 'LPU-MC-170', name: 'Prabhjot Kaur', gender: 'female', role: 'Mess Chef', assignedZone: 'GH-6 Evening Mess Kitchen', shiftTime: '01:00 PM – 09:00 PM IST', attendancePercent: 95.1, paidLeaves: 5, sickLeaves: 4, baseSalary: 22900, overtimePay: 1850, festivalBonus: 5200, supervisor: 'Chef Narinder Rana', buddyName: 'Gurjit Kaur' },
  { uid: 'LPU-MC-171', name: 'Anil Kumar', gender: 'male', role: 'Mess Chef', assignedZone: 'Block 13 VIP Guest House Kitchen', shiftTime: '07:00 AM – 03:00 PM IST', attendancePercent: 96.9, paidLeaves: 6, sickLeaves: 4, baseSalary: 23800, overtimePay: 2150, festivalBonus: 5600, supervisor: 'Chef Narinder Rana', buddyName: 'Rakesh Kumar' },
  { uid: 'LPU-MC-172', name: 'Gurjit Kaur', gender: 'female', role: 'Mess Chef', assignedZone: 'Faculty Club Kitchen', shiftTime: '07:30 AM – 03:30 PM IST', attendancePercent: 96.2, paidLeaves: 6, sickLeaves: 4, baseSalary: 23200, overtimePay: 1700, festivalBonus: 5400, supervisor: 'Chef Narinder Rana', buddyName: 'Prabhjot Kaur' },
  { uid: 'LPU-MC-173', name: 'Ram Kumar', gender: 'male', role: 'Mess Chef', assignedZone: 'BH-5 Dining Kitchen', shiftTime: '05:30 AM – 01:30 PM IST', attendancePercent: 94.4, paidLeaves: 5, sickLeaves: 4, baseSalary: 22800, overtimePay: 1950, festivalBonus: 5200, supervisor: 'Chef Narinder Rana', buddyName: 'Mahinder Singh' },
  { uid: 'LPU-MC-174', name: 'Mahinder Singh', gender: 'male', role: 'Mess Chef', assignedZone: 'Central Mess Bakery Unit', shiftTime: '06:00 AM – 02:00 PM IST', attendancePercent: 95.5, paidLeaves: 6, sickLeaves: 3, baseSalary: 23400, overtimePay: 2000, festivalBonus: 5400, supervisor: 'Chef Narinder Rana', buddyName: 'Ram Kumar' },

  // MESS HELPERS (21 workers: 9 Male, 12 Female)
  { uid: 'LPU-MH-175', name: 'Sudesh Kumari', gender: 'female', role: 'Mess Helper', assignedZone: 'Central Mess Serving Line A', shiftTime: '06:30 AM – 02:30 PM IST', attendancePercent: 94.5, paidLeaves: 5, sickLeaves: 4, baseSalary: 16800, overtimePay: 1100, festivalBonus: 4200, supervisor: 'Pankaj Negi', buddyName: 'Sharda Devi' },
  { uid: 'LPU-MH-176', name: 'Sharda Devi', gender: 'female', role: 'Mess Helper', assignedZone: 'BH-4 Dining Hall Counter', shiftTime: '06:30 AM – 02:30 PM IST', attendancePercent: 95.2, paidLeaves: 6, sickLeaves: 4, baseSalary: 16800, overtimePay: 1200, festivalBonus: 4200, supervisor: 'Pankaj Negi', buddyName: 'Sudesh Kumari' },
  { uid: 'LPU-MH-177', name: 'Pardeep Kumar', gender: 'male', role: 'Mess Helper', assignedZone: 'BH-4 Dishwash & Utensil Bay', shiftTime: '07:00 AM – 03:00 PM IST', attendancePercent: 93.1, paidLeaves: 5, sickLeaves: 3, baseSalary: 16900, overtimePay: 1350, festivalBonus: 4200, supervisor: 'Pankaj Negi', buddyName: 'Ajay Kumar' },
  { uid: 'LPU-MH-178', name: 'Santosh Kumari', gender: 'female', role: 'Mess Helper', assignedZone: 'GH-2 Serving Counter', shiftTime: '06:30 AM – 02:30 PM IST', attendancePercent: 96.0, paidLeaves: 6, sickLeaves: 4, baseSalary: 16900, overtimePay: 1150, festivalBonus: 4300, supervisor: 'Pankaj Negi', buddyName: 'Mamta Devi' },
  { uid: 'LPU-MH-179', name: 'Ajay Kumar', gender: 'male', role: 'Mess Helper', assignedZone: 'BH-6 Mega Mess Tray Bay', shiftTime: '07:00 AM – 03:00 PM IST', attendancePercent: 92.4, paidLeaves: 4, sickLeaves: 4, baseSalary: 16800, overtimePay: 1300, festivalBonus: 4100, supervisor: 'Pankaj Negi', buddyName: 'Pardeep Kumar' },
  { uid: 'LPU-MH-180', name: 'Mamta Devi', gender: 'female', role: 'Mess Helper', assignedZone: 'GH-3 Water & Salad Bar', shiftTime: '07:00 AM – 03:00 PM IST', attendancePercent: 94.8, paidLeaves: 5, sickLeaves: 4, baseSalary: 16800, overtimePay: 1100, festivalBonus: 4200, supervisor: 'Pankaj Negi', buddyName: 'Santosh Kumari' },
  { uid: 'LPU-MH-181', name: 'Renu Bala', gender: 'female', role: 'Mess Helper', assignedZone: 'Staff Canteen Serving Desk', shiftTime: '08:00 AM – 04:00 PM IST', attendancePercent: 95.7, paidLeaves: 6, sickLeaves: 4, baseSalary: 17000, overtimePay: 1200, festivalBonus: 4300, supervisor: 'Pankaj Negi', buddyName: 'Veena Kumari' },
  { uid: 'LPU-MH-182', name: 'Joginder Pal', gender: 'male', role: 'Mess Helper', assignedZone: 'Central Mess Store & Ration', shiftTime: '06:00 AM – 02:00 PM IST', attendancePercent: 93.8, paidLeaves: 5, sickLeaves: 3, baseSalary: 17100, overtimePay: 1400, festivalBonus: 4300, supervisor: 'Pankaj Negi', buddyName: 'Kishan Dev' },
  { uid: 'LPU-MH-183', name: 'Veena Kumari', gender: 'female', role: 'Mess Helper', assignedZone: 'GH-1 Dining Line B', shiftTime: '06:30 AM – 02:30 PM IST', attendancePercent: 94.1, paidLeaves: 5, sickLeaves: 4, baseSalary: 16800, overtimePay: 1150, festivalBonus: 4200, supervisor: 'Pankaj Negi', buddyName: 'Renu Bala' },
  { uid: 'LPU-MH-184', name: 'Kusum Lata', gender: 'female', role: 'Mess Helper', assignedZone: 'GH-4 Tray & Tea Counter', shiftTime: '07:00 AM – 03:00 PM IST', attendancePercent: 95.3, paidLeaves: 6, sickLeaves: 4, baseSalary: 16900, overtimePay: 1100, festivalBonus: 4200, supervisor: 'Pankaj Negi', buddyName: 'Nirmala Devi' },
  { uid: 'LPU-MH-185', name: 'Kishan Dev', gender: 'male', role: 'Mess Helper', assignedZone: 'BH-1 Serving & Refill Bay', shiftTime: '01:00 PM – 09:00 PM IST', attendancePercent: 92.6, paidLeaves: 4, sickLeaves: 4, baseSalary: 16900, overtimePay: 1450, festivalBonus: 4200, supervisor: 'Pankaj Negi', buddyName: 'Joginder Pal' },
  { uid: 'LPU-MH-186', name: 'Nirmala Devi', gender: 'female', role: 'Mess Helper', assignedZone: 'Uni Hospital Patient Meals', shiftTime: '06:30 AM – 02:30 PM IST', attendancePercent: 96.4, paidLeaves: 6, sickLeaves: 4, baseSalary: 17200, overtimePay: 1300, festivalBonus: 4400, supervisor: 'Pankaj Negi', buddyName: 'Kusum Lata' },
  { uid: 'LPU-MH-187', name: 'Vijay Kumar', gender: 'male', role: 'Mess Helper', assignedZone: 'Uni Food Court Block 15', shiftTime: '09:00 AM – 05:00 PM IST', attendancePercent: 93.4, paidLeaves: 5, sickLeaves: 3, baseSalary: 16900, overtimePay: 1250, festivalBonus: 4200, supervisor: 'Pankaj Negi', buddyName: 'Ravinder Singh' },
  { uid: 'LPU-MH-188', name: 'Archana Devi', gender: 'female', role: 'Mess Helper', assignedZone: 'GH-5 Serving Counter', shiftTime: '06:30 AM – 02:30 PM IST', attendancePercent: 94.7, paidLeaves: 5, sickLeaves: 4, baseSalary: 16800, overtimePay: 1150, festivalBonus: 4200, supervisor: 'Pankaj Negi', buddyName: 'Sheela Devi' },
  { uid: 'LPU-MH-189', name: 'Ravinder Singh', gender: 'male', role: 'Mess Helper', assignedZone: 'BH-2 Mess Dishwash Area', shiftTime: '01:00 PM – 09:00 PM IST', attendancePercent: 91.7, paidLeaves: 4, sickLeaves: 4, baseSalary: 16800, overtimePay: 1350, festivalBonus: 4100, supervisor: 'Pankaj Negi', buddyName: 'Vijay Kumar' },
  { uid: 'LPU-MH-190', name: 'Sheela Devi', gender: 'female', role: 'Mess Helper', assignedZone: 'GH-6 Roti & Serving Bay', shiftTime: '06:30 AM – 02:30 PM IST', attendancePercent: 95.0, paidLeaves: 6, sickLeaves: 4, baseSalary: 16900, overtimePay: 1200, festivalBonus: 4200, supervisor: 'Pankaj Negi', buddyName: 'Archana Devi' },
  { uid: 'LPU-MH-191', name: 'Naresh Gupta', gender: 'male', role: 'Mess Helper', assignedZone: 'BH-3 Mess Tray Line', shiftTime: '07:00 AM – 03:00 PM IST', attendancePercent: 93.6, paidLeaves: 5, sickLeaves: 3, baseSalary: 16900, overtimePay: 1250, festivalBonus: 4200, supervisor: 'Pankaj Negi', buddyName: 'Jatinder Kumar' },
  { uid: 'LPU-MH-192', name: 'Vandana Sharma', gender: 'female', role: 'Mess Helper', assignedZone: 'Faculty Club Pantry', shiftTime: '08:00 AM – 04:00 PM IST', attendancePercent: 96.1, paidLeaves: 6, sickLeaves: 4, baseSalary: 17100, overtimePay: 1200, festivalBonus: 4300, supervisor: 'Pankaj Negi', buddyName: 'Parveen Kaur' },
  { uid: 'LPU-MH-193', name: 'Jatinder Kumar', gender: 'male', role: 'Mess Helper', assignedZone: 'BH-5 Dining Hall Refill', shiftTime: '01:00 PM – 09:00 PM IST', attendancePercent: 92.9, paidLeaves: 5, sickLeaves: 4, baseSalary: 16800, overtimePay: 1300, festivalBonus: 4200, supervisor: 'Pankaj Negi', buddyName: 'Naresh Gupta' },
  { uid: 'LPU-MH-194', name: 'Parveen Kaur', gender: 'female', role: 'Mess Helper', assignedZone: 'Central Mess Beverage Counter', shiftTime: '07:00 AM – 03:00 PM IST', attendancePercent: 95.4, paidLeaves: 6, sickLeaves: 4, baseSalary: 17000, overtimePay: 1150, festivalBonus: 4300, supervisor: 'Pankaj Negi', buddyName: 'Vandana Sharma' },
  { uid: 'LPU-MH-195', name: 'Avtar Singh', gender: 'male', role: 'Mess Helper', assignedZone: 'BH-6 Evening Dining Counter', shiftTime: '02:00 PM – 10:00 PM IST', attendancePercent: 94.0, paidLeaves: 5, sickLeaves: 4, baseSalary: 17000, overtimePay: 1400, festivalBonus: 4200, supervisor: 'Pankaj Negi', buddyName: 'Gurbax Singh' },

  // MAINTENANCE TECHNICIANS (20 workers: 11 Male, 9 Female)
  { uid: 'LPU-MT-196', name: 'Kuldeep Sharma', gender: 'male', role: 'Maintenance', assignedZone: 'Block 13 Electrical Panel', shiftTime: '08:00 AM – 04:00 PM IST', attendancePercent: 96.5, paidLeaves: 6, sickLeaves: 4, baseSalary: 22400, overtimePay: 2100, festivalBonus: 5200, supervisor: 'Er. Rohit Sharma', buddyName: 'Surinder Pal' },
  { uid: 'LPU-MT-197', name: 'Surinder Pal', gender: 'male', role: 'Maintenance', assignedZone: 'BH-4 Plumbing & HVAC', shiftTime: '08:00 AM – 04:00 PM IST', attendancePercent: 95.1, paidLeaves: 5, sickLeaves: 4, baseSalary: 22000, overtimePay: 1950, festivalBonus: 5000, supervisor: 'Er. Rohit Sharma', buddyName: 'Kuldeep Sharma' },
  { uid: 'LPU-MT-198', name: 'Harjinder Kaur', gender: 'female', role: 'Maintenance', assignedZone: 'Block 32 Smart Classrooms', shiftTime: '08:30 AM – 04:30 PM IST', attendancePercent: 97.0, paidLeaves: 6, sickLeaves: 4, baseSalary: 22500, overtimePay: 1750, festivalBonus: 5300, supervisor: 'Er. Neha Kapoor', buddyName: 'Sukhjit Kaur' },
  { uid: 'LPU-MT-199', name: 'Ashok Kumar', gender: 'male', role: 'Maintenance', assignedZone: 'Central Power Substation', shiftTime: '07:00 AM – 03:00 PM IST', attendancePercent: 94.8, paidLeaves: 5, sickLeaves: 3, baseSalary: 22800, overtimePay: 2200, festivalBonus: 5200, supervisor: 'Er. Rohit Sharma', buddyName: 'Nirmal Singh' },
  { uid: 'LPU-MT-200', name: 'Sukhjit Kaur', gender: 'female', role: 'Maintenance', assignedZone: 'Block 29 Library HVAC & Lighting', shiftTime: '08:00 AM – 04:00 PM IST', attendancePercent: 95.6, paidLeaves: 6, sickLeaves: 4, baseSalary: 22100, overtimePay: 1650, festivalBonus: 5100, supervisor: 'Er. Neha Kapoor', buddyName: 'Harjinder Kaur' },
  { uid: 'LPU-MT-201', name: 'Nirmal Singh', gender: 'male', role: 'Maintenance', assignedZone: 'GH-4 Water Pump House', shiftTime: '07:00 AM – 03:00 PM IST', attendancePercent: 93.7, paidLeaves: 5, sickLeaves: 4, baseSalary: 21800, overtimePay: 1850, festivalBonus: 4900, supervisor: 'Er. Rohit Sharma', buddyName: 'Ashok Kumar' },
  { uid: 'LPU-MT-202', name: 'Bhupinder Sandhu', gender: 'male', role: 'Maintenance', assignedZone: 'Shanti Devi Auditorium AV Rig', shiftTime: '09:00 AM – 05:00 PM IST', attendancePercent: 96.1, paidLeaves: 6, sickLeaves: 4, baseSalary: 22900, overtimePay: 2150, festivalBonus: 5400, supervisor: 'Er. Rohit Sharma', buddyName: 'Tejinder Singh' },
  { uid: 'LPU-MT-203', name: 'Davinder Kaur', gender: 'female', role: 'Maintenance', assignedZone: 'Uni Hospital Generator & UPS', shiftTime: '08:00 AM – 04:00 PM IST', attendancePercent: 96.4, paidLeaves: 6, sickLeaves: 4, baseSalary: 22600, overtimePay: 1800, festivalBonus: 5300, supervisor: 'Er. Neha Kapoor', buddyName: 'Jasvir Kaur' },
  { uid: 'LPU-MT-204', name: 'Tejinder Singh', gender: 'male', role: 'Maintenance', assignedZone: 'Uni Stadium Floodlights', shiftTime: '02:00 PM – 10:00 PM IST', attendancePercent: 94.2, paidLeaves: 5, sickLeaves: 3, baseSalary: 22200, overtimePay: 2000, festivalBonus: 5000, supervisor: 'Er. Rohit Sharma', buddyName: 'Bhupinder Sandhu' },
  { uid: 'LPU-MT-205', name: 'Jasvir Kaur', gender: 'female', role: 'Maintenance', assignedZone: 'Block 34 Robotics Lab Power', shiftTime: '08:30 AM – 04:30 PM IST', attendancePercent: 95.3, paidLeaves: 5, sickLeaves: 4, baseSalary: 22300, overtimePay: 1700, festivalBonus: 5100, supervisor: 'Er. Neha Kapoor', buddyName: 'Davinder Kaur' },
  { uid: 'LPU-MT-206', name: 'Harpreet Sidhu', gender: 'male', role: 'Maintenance', assignedZone: 'BH-6 Solar Water Heaters', shiftTime: '07:30 AM – 03:30 PM IST', attendancePercent: 93.9, paidLeaves: 5, sickLeaves: 4, baseSalary: 21900, overtimePay: 1900, festivalBonus: 5000, supervisor: 'Er. Rohit Sharma', buddyName: 'Charanjit Bains' },
  { uid: 'LPU-MT-207', name: 'Amanpreet Kaur', gender: 'female', role: 'Maintenance', assignedZone: 'Block 14 CCTV & Network Racks', shiftTime: '08:00 AM – 04:00 PM IST', attendancePercent: 96.7, paidLeaves: 6, sickLeaves: 4, baseSalary: 22700, overtimePay: 1850, festivalBonus: 5300, supervisor: 'Er. Neha Kapoor', buddyName: 'Meenakshi Sharma' },
  { uid: 'LPU-MT-208', name: 'Charanjit Bains', gender: 'male', role: 'Maintenance', assignedZone: 'BH-1 Lift & Fire Safety', shiftTime: '08:00 AM – 04:00 PM IST', attendancePercent: 94.6, paidLeaves: 5, sickLeaves: 4, baseSalary: 22200, overtimePay: 1950, festivalBonus: 5100, supervisor: 'Er. Rohit Sharma', buddyName: 'Harpreet Sidhu' },
  { uid: 'LPU-MT-209', name: 'Meenakshi Sharma', gender: 'female', role: 'Maintenance', assignedZone: 'Block 15 Intercom & Access Control', shiftTime: '08:30 AM – 04:30 PM IST', attendancePercent: 95.8, paidLeaves: 6, sickLeaves: 4, baseSalary: 22400, overtimePay: 1650, festivalBonus: 5200, supervisor: 'Er. Neha Kapoor', buddyName: 'Amanpreet Kaur' },
  { uid: 'LPU-MT-210', name: 'Sunil Sharma', gender: 'male', role: 'Maintenance', assignedZone: 'Uni Mall Chiller Plant', shiftTime: '08:00 AM – 04:00 PM IST', attendancePercent: 93.2, paidLeaves: 4, sickLeaves: 3, baseSalary: 22100, overtimePay: 2050, festivalBonus: 5000, supervisor: 'Er. Rohit Sharma', buddyName: 'Baljinder Grewal' },
  { uid: 'LPU-MT-211', name: 'Inderjit Kaur', gender: 'female', role: 'Maintenance', assignedZone: 'GH-3 Solar & Hot Water Line', shiftTime: '07:30 AM – 03:30 PM IST', attendancePercent: 95.0, paidLeaves: 5, sickLeaves: 4, baseSalary: 22000, overtimePay: 1700, festivalBonus: 5000, supervisor: 'Er. Neha Kapoor', buddyName: 'Sarabjit Kaur' },
  { uid: 'LPU-MT-212', name: 'Baljinder Grewal', gender: 'male', role: 'Maintenance', assignedZone: 'Baldev Raj Unipolis Sound & AC', shiftTime: '01:00 PM – 09:00 PM IST', attendancePercent: 94.4, paidLeaves: 5, sickLeaves: 4, baseSalary: 22500, overtimePay: 2100, festivalBonus: 5200, supervisor: 'Er. Rohit Sharma', buddyName: 'Sunil Sharma' },
  { uid: 'LPU-MT-213', name: 'Sarabjit Kaur', gender: 'female', role: 'Maintenance', assignedZone: 'GH-1 Lift & Emergency Lighting', shiftTime: '08:00 AM – 04:00 PM IST', attendancePercent: 96.2, paidLeaves: 6, sickLeaves: 4, baseSalary: 22300, overtimePay: 1750, festivalBonus: 5100, supervisor: 'Er. Neha Kapoor', buddyName: 'Inderjit Kaur' },
  { uid: 'LPU-MT-214', name: 'Hardeep Brar', gender: 'male', role: 'Maintenance', assignedZone: 'Main Gate Boom Barriers', shiftTime: '07:00 AM – 03:00 PM IST', attendancePercent: 95.5, paidLeaves: 6, sickLeaves: 3, baseSalary: 22400, overtimePay: 1950, festivalBonus: 5200, supervisor: 'Er. Rohit Sharma', buddyName: 'Gurbax Singh' },
  { uid: 'LPU-MT-215', name: 'Gurbax Singh', gender: 'male', role: 'Maintenance', assignedZone: 'RO Water Plant · Sector B', shiftTime: '06:30 AM – 02:30 PM IST', attendancePercent: 94.9, paidLeaves: 5, sickLeaves: 4, baseSalary: 21900, overtimePay: 1850, festivalBonus: 5000, supervisor: 'Er. Rohit Sharma', buddyName: 'Hardeep Brar' },
];

// Add 5 extra female maintenance/housekeeping/support entries? Wait: RAW_STAFF_SEEDS already has 115 records (101..215 = 115 workers!).
export const STAFF_WORKERS_DATABASE: StaffWorkerRecord[] = RAW_STAFF_SEEDS.map((seed, index) => ({
  id: seed.uid,
  uid: seed.uid,
  name: seed.name,
  gender: seed.gender,
  role: seed.role,
  roleLabel: seed.role,
  assignedZone: seed.assignedZone,
  area: seed.assignedZone,
  shiftTime: seed.shiftTime,
  supervisor: seed.supervisor,
  buddyName: seed.buddyName,
  buddyDistance: `${150 + ((index * 37) % 240)}m away · ETA ${3 + (index % 4)} mins`,
  attendancePercent: seed.attendancePercent,
  leavesLeft: {
    paid: seed.paidLeaves,
    sick: seed.sickLeaves,
  },
  baseSalary: seed.baseSalary,
  overtimePay: seed.overtimePay,
  festivalBonus: seed.festivalBonus,
  tasks: buildRoleTasks(seed.uid, seed.role, seed.assignedZone),
}));

export const MALE_WORKERS_POOL: StaffWorkerRecord[] = STAFF_WORKERS_DATABASE.filter(
  (w) => w.gender === 'male'
);

export const FEMALE_WORKERS_POOL: StaffWorkerRecord[] = STAFF_WORKERS_DATABASE.filter(
  (w) => w.gender === 'female'
);

export function getWorkerByUid(uid: string | null | undefined): StaffWorkerRecord | undefined {
  if (!uid) return undefined;
  return STAFF_WORKERS_DATABASE.find((w) => w.uid === uid);
}
