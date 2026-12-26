/**
 * Representative Interactive Demo Store for KHETPILOT (Dharti Agri Rentals, Indore MP).
 * Used ONLY when live Supabase credentials are not configured in .env.
 * Always clearly labeled as "Demo Mode" in the UI.
 */

const STORAGE_KEY = 'khetpilot_demo_state_v1';

const daysFromNow = (offset) => {
  const d = new Date();
  d.setDate(d.getDate() + offset);
  return d.toISOString().slice(0, 10);
};

export function createInitialDemoState() {
  return {
    seasons: [
      { id: 'sn_kharif', name: 'Kharif 2026', name_hi: 'खरीफ 2026 (सोयाबीन)', crop_focus: 'Soybean', start_date: '2026-06-15', end_date: '2026-10-31', is_active: true },
      { id: 'sn_rabi', name: 'Rabi 2026-27', name_hi: 'रबी 2026-27 (गेहूँ)', crop_focus: 'Wheat', start_date: '2026-11-01', end_date: '2027-04-15', is_active: false }
    ],
    villages: [
      { id: 'v_01', name: 'Sanwer', name_hi: 'सांवेर', district: 'Indore', bigha_to_acre_factor: 0.625, travel_time_mins: 20, distance_km: 12, is_serviceable: true, group_discount_pct: 5 },
      { id: 'v_02', name: 'Depalpur', name_hi: 'देपालपुर', district: 'Indore', bigha_to_acre_factor: 0.625, travel_time_mins: 35, distance_km: 22, is_serviceable: true, group_discount_pct: 5 },
      { id: 'v_03', name: 'Hatod', name_hi: 'हातोद', district: 'Indore', bigha_to_acre_factor: 0.6, travel_time_mins: 22, distance_km: 14.5, is_serviceable: true, group_discount_pct: 3 },
      { id: 'v_04', name: 'Kshipra', name_hi: 'क्षिप्रा', district: 'Indore', bigha_to_acre_factor: 0.625, travel_time_mins: 28, distance_km: 18, is_serviceable: true, group_discount_pct: 4 },
      { id: 'v_05', name: 'Mhowgaon', name_hi: 'महूगांव', district: 'Indore', bigha_to_acre_factor: 0.58, travel_time_mins: 40, distance_km: 26, is_serviceable: true, group_discount_pct: 5 },
      { id: 'v_06', name: 'Manglia', name_hi: 'मांगलिया', district: 'Indore', bigha_to_acre_factor: 0.625, travel_time_mins: 25, distance_km: 16, is_serviceable: true, group_discount_pct: 0 },
      { id: 'v_07', name: 'Betma', name_hi: 'बेटमा', district: 'Indore', bigha_to_acre_factor: 0.625, travel_time_mins: 32, distance_km: 20.5, is_serviceable: true, group_discount_pct: 5 },
      { id: 'v_08', name: 'Kampel', name_hi: 'कम्पेल', district: 'Indore', bigha_to_acre_factor: 0.6, travel_time_mins: 30, distance_km: 19, is_serviceable: true, group_discount_pct: 3 },
      { id: 'v_09', name: 'Khudel', name_hi: 'खुड़ैल', district: 'Indore', bigha_to_acre_factor: 0.625, travel_time_mins: 24, distance_km: 15, is_serviceable: true, group_discount_pct: 0 },
      { id: 'v_10', name: 'Gautampura', name_hi: 'गौतमपुरा', district: 'Indore', bigha_to_acre_factor: 0.625, travel_time_mins: 45, distance_km: 31, is_serviceable: true, group_discount_pct: 6 },
      { id: 'v_11', name: 'Rau', name_hi: 'राऊ', district: 'Indore', bigha_to_acre_factor: 0.6, travel_time_mins: 18, distance_km: 10.5, is_serviceable: true, group_discount_pct: 0 },
      { id: 'v_12', name: 'Simrol', name_hi: 'सिमरोल', district: 'Indore', bigha_to_acre_factor: 0.58, travel_time_mins: 38, distance_km: 24, is_serviceable: true, group_discount_pct: 4 }
    ],
    farmer_groups: [
      { id: 'grp_01', name: 'Sanwer Patidar Samuh', village_id: 'v_01', leader_name: 'Govind Patidar', leader_phone: '+919826200101', agreed_discount_pct: 5 },
      { id: 'grp_02', name: 'Depalpur Kisan Club', village_id: 'v_02', leader_name: 'Shyamlal Verma', leader_phone: '+919826200202', agreed_discount_pct: 5 }
    ],
    machine_types: [
      { id: 'mt_tr', slug: 'tractor_rotavator', name_en: 'Tractor + Rotavator', name_hi: 'ट्रैक्टर + रोटावेटर', billing_unit: 'hour', rate_amount: 1000, deposit_amount: 0, inclusions_en: 'Tractor, rotavator, operator & diesel included', inclusions_hi: 'ट्रैक्टर, रोटावेटर, ऑपरेटर और डीज़ल शामिल' },
      { id: 'mt_sd', slug: 'seed_drill', name_en: 'Seed Drill', name_hi: 'सीड ड्रिल (बुवाई मशीन)', billing_unit: 'acre', rate_amount: 900, deposit_amount: 0, inclusions_en: 'Seed drill, tractor & operator included', inclusions_hi: 'सीड ड्रिल, ट्रैक्टर और ऑपरेटर शामिल' },
      { id: 'mt_ch', slug: 'combine_harvester', name_en: 'Combine Harvester', name_hi: 'कंबाइन हार्वेस्टर', billing_unit: 'acre', rate_amount: 2000, deposit_amount: 0, inclusions_en: 'Combine harvester & operator included', inclusions_hi: 'कंबाइन हार्वेस्टर और ऑपरेटर शामिल' },
      { id: 'mt_sr', slug: 'straw_reaper', name_en: 'Straw Reaper', name_hi: 'स्ट्रॉ रीपर (भूसा मशीन)', billing_unit: 'acre', rate_amount: 1200, deposit_amount: 0, inclusions_en: 'Straw reaper, tractor & operator included', inclusions_hi: 'स्ट्रॉ रीपर, ट्रैक्टर और ऑपरेटर शामिल' }
    ],
    machines: [
      { id: 'm_tr1', machine_type_id: 'mt_tr', asset_code: 'TR-01', name: 'Mahindra Arjun Novo 605', registration_number: 'MP-09-AB-1101', model_year: 2023, current_hour_meter: 1420.5, last_service_hour_meter: 1250, next_service_due_hours: 1500, status: 'available' },
      { id: 'm_tr2', machine_type_id: 'mt_tr', asset_code: 'TR-02', name: 'John Deere 5310', registration_number: 'MP-09-AB-1102', model_year: 2022, current_hour_meter: 1865.0, last_service_hour_meter: 1700, next_service_due_hours: 1950, status: 'in_use' },
      { id: 'm_tr3', machine_type_id: 'mt_tr', asset_code: 'TR-03', name: 'Swaraj 855 FE', registration_number: 'MP-09-AB-1103', model_year: 2024, current_hour_meter: 890.0, last_service_hour_meter: 750, next_service_due_hours: 1000, status: 'available' },
      { id: 'm_tr4', machine_type_id: 'mt_tr', asset_code: 'TR-04', name: 'Sonalika DI 750 III', registration_number: 'MP-09-AB-1104', model_year: 2021, current_hour_meter: 2248.0, last_service_hour_meter: 2000, next_service_due_hours: 2250, status: 'breakdown' },
      { id: 'm_tr5', machine_type_id: 'mt_tr', asset_code: 'TR-05', name: 'Massey Ferguson 9500', registration_number: 'MP-09-AB-1105', model_year: 2023, current_hour_meter: 1180.0, last_service_hour_meter: 1000, next_service_due_hours: 1250, status: 'available' },
      { id: 'm_tr6', machine_type_id: 'mt_tr', asset_code: 'TR-06', name: 'Mahindra Yuvo 575', registration_number: 'MP-09-AB-1106', model_year: 2022, current_hour_meter: 1640.0, last_service_hour_meter: 1500, next_service_due_hours: 1750, status: 'assigned' },
      { id: 'm_tr7', machine_type_id: 'mt_tr', asset_code: 'TR-07', name: 'John Deere 5050D', registration_number: 'MP-09-AB-1107', model_year: 2024, current_hour_meter: 620.0, last_service_hour_meter: 500, next_service_due_hours: 750, status: 'available' },
      { id: 'm_tr8', machine_type_id: 'mt_tr', asset_code: 'TR-08', name: 'Swaraj 744 XT', registration_number: 'MP-09-AB-1108', model_year: 2020, current_hour_meter: 2710.0, last_service_hour_meter: 2500, next_service_due_hours: 2750, status: 'maintenance' },
      { id: 'm_sd1', machine_type_id: 'mt_sd', asset_code: 'SD-01', name: 'Zero-Till Seed Drill 01', registration_number: '—', model_year: 2023, current_hour_meter: 520, last_service_hour_meter: 400, next_service_due_hours: 600, status: 'available' },
      { id: 'm_sd2', machine_type_id: 'mt_sd', asset_code: 'SD-02', name: 'Multi-Crop Seed Drill 02', registration_number: '—', model_year: 2022, current_hour_meter: 680, last_service_hour_meter: 600, next_service_due_hours: 800, status: 'in_use' },
      { id: 'm_sd3', machine_type_id: 'mt_sd', asset_code: 'SD-03', name: 'Multi-Crop Seed Drill 03', registration_number: '—', model_year: 2023, current_hour_meter: 490, last_service_hour_meter: 400, next_service_due_hours: 600, status: 'available' },
      { id: 'm_sd4', machine_type_id: 'mt_sd', asset_code: 'SD-04', name: 'Soybean Planter 04', registration_number: '—', model_year: 2024, current_hour_meter: 310, last_service_hour_meter: 200, next_service_due_hours: 400, status: 'available' },
      { id: 'm_sd5', machine_type_id: 'mt_sd', asset_code: 'SD-05', name: 'Heavy Seed Drill 05', registration_number: '—', model_year: 2021, current_hour_meter: 790, last_service_hour_meter: 600, next_service_due_hours: 800, status: 'available' },
      { id: 'm_ch1', machine_type_id: 'mt_ch', asset_code: 'CH-01', name: 'Kartar 4000 Combine', registration_number: 'MP-09-CH-2201', model_year: 2022, current_hour_meter: 940, last_service_hour_meter: 800, next_service_due_hours: 1000, status: 'available' },
      { id: 'm_ch2', machine_type_id: 'mt_ch', asset_code: 'CH-02', name: 'Preet 987 Combine (New)', registration_number: 'MP-09-CH-2202', model_year: 2025, current_hour_meter: 285, last_service_hour_meter: 200, next_service_due_hours: 400, status: 'available' },
      { id: 'm_sr1', machine_type_id: 'mt_sr', asset_code: 'SR-01', name: 'Fieldking Straw Reaper 01', registration_number: '—', model_year: 2023, current_hour_meter: 410, last_service_hour_meter: 400, next_service_due_hours: 600, status: 'available' },
      { id: 'm_sr2', machine_type_id: 'mt_sr', asset_code: 'SR-02', name: 'Dashmesh Straw Reaper 02', registration_number: '—', model_year: 2024, current_hour_meter: 195, last_service_hour_meter: 0, next_service_due_hours: 200, status: 'available' }
    ],
    operators: [
      { id: 'op_01', operator_code: 'OP-01', full_name: 'Ramesh Patidar', phone: '+919826100101', daily_wage: 700, skills: ['tractor_rotavator', 'seed_drill'], is_available: true, hours_this_month: 142 },
      { id: 'op_02', operator_code: 'OP-02', full_name: 'Suresh Verma', phone: '+919826100102', daily_wage: 650, skills: ['tractor_rotavator', 'seed_drill'], is_available: true, hours_this_month: 128 },
      { id: 'op_03', operator_code: 'OP-03', full_name: 'Dinesh Chouhan', phone: '+919826100103', daily_wage: 850, skills: ['combine_harvester', 'straw_reaper'], is_available: true, hours_this_month: 164 },
      { id: 'op_04', operator_code: 'OP-04', full_name: 'Mahesh Yadav', phone: '+919826100104', daily_wage: 650, skills: ['tractor_rotavator'], is_available: true, hours_this_month: 112 },
      { id: 'op_05', operator_code: 'OP-05', full_name: 'Kailash Malviya', phone: '+919826100105', daily_wage: 700, skills: ['tractor_rotavator', 'straw_reaper'], is_available: true, hours_this_month: 96 },
      { id: 'op_06', operator_code: 'OP-06', full_name: 'Vikram Rathore', phone: '+919826100106', daily_wage: 850, skills: ['combine_harvester'], is_available: true, hours_this_month: 150 },
      { id: 'op_07', operator_code: 'OP-07', full_name: 'Santosh Prajapati', phone: '+919826100107', daily_wage: 650, skills: ['tractor_rotavator', 'seed_drill'], is_available: true, hours_this_month: 108 },
      { id: 'op_08', operator_code: 'OP-08', full_name: 'Mukesh Solanki', phone: '+919826100108', daily_wage: 650, skills: ['tractor_rotavator', 'seed_drill'], is_available: true, hours_this_month: 88 },
      { id: 'op_09', operator_code: 'OP-09', full_name: 'Rajesh Tiwari', phone: '+919826100109', daily_wage: 700, skills: ['tractor_rotavator', 'straw_reaper'], is_available: true, hours_this_month: 120 },
      { id: 'op_10', operator_code: 'OP-10', full_name: 'Harish Patel', phone: '+919826100110', daily_wage: 650, skills: ['tractor_rotavator'], is_available: false, hours_this_month: 74 }
    ],
    farmers: [
      { id: 'f_01', farmer_code: 'KM-1001', full_name: 'Govind Patidar', phone: '+919826200101', alternate_phone: '+919826200199', village_id: 'v_01', group_id: 'grp_01', address: 'Near Shiv Mandir, Sanwer', preferred_language: 'hi', credit_limit: 40000, status: 'active', registered_at: '2025-06-10', notes: 'Returning farmer, pays promptly after soybean sale' },
      { id: 'f_02', farmer_code: 'KM-1002', full_name: 'Shyamlal Verma', phone: '+919826200202', alternate_phone: '', village_id: 'v_02', group_id: 'grp_02', address: 'Main Road, Depalpur', preferred_language: 'hi', credit_limit: 30000, status: 'active', registered_at: '2025-06-14', notes: 'Prefers morning slot for sowing' },
      { id: 'f_03', farmer_code: 'KM-1003', full_name: 'Ratanlal Choudhary', phone: '+919826200303', alternate_phone: '', village_id: 'v_03', group_id: null, address: 'Bazar Chowk, Hatod', preferred_language: 'hi', credit_limit: 25000, status: 'active', registered_at: '2025-07-02', notes: 'Usually sends WhatsApp voice notes' },
      { id: 'f_04', farmer_code: 'KM-1004', full_name: 'Bhagwan Singh Thakur', phone: '+919826200404', alternate_phone: '', village_id: 'v_04', group_id: null, address: 'Kshipra Nadi Marg', preferred_language: 'en', credit_limit: 50000, status: 'active', registered_at: '2025-05-22', notes: 'Large wheat acreage, combines + straw reaper' },
      { id: 'f_05', farmer_code: 'KM-1005', full_name: 'Kamlesh Sharma', phone: '+919826200505', alternate_phone: '', village_id: 'v_07', group_id: null, address: 'Station Road, Betma', preferred_language: 'hi', credit_limit: 20000, status: 'active', registered_at: '2025-10-18', notes: 'Regular sprayer borrower' },
      { id: 'f_06', farmer_code: 'KM-1006', full_name: 'Narayan Das Bairagi', phone: '+919826200606', alternate_phone: '', village_id: 'v_08', group_id: null, address: 'Kampel Khurd', preferred_language: 'hi', credit_limit: 25000, status: 'active', registered_at: '2026-01-09', notes: '' }
    ],
    fields: [
      { id: 'fld_01', farmer_id: 'f_01', village_id: 'v_01', field_name: 'Nahar Wala Khet', reported_area: 8, reported_unit: 'bigha', bigha_factor_used: 0.625, area_acres: 5.0, current_crop: 'Soybean', gps_lat: 22.9762, gps_lng: 75.8263 },
      { id: 'fld_02', farmer_id: 'f_01', village_id: 'v_01', field_name: 'Pipal Chauraha Plot', reported_area: 4, reported_unit: 'bigha', bigha_factor_used: 0.625, area_acres: 2.5, current_crop: 'Wheat', gps_lat: null, gps_lng: null },
      { id: 'fld_03', farmer_id: 'f_02', village_id: 'v_02', field_name: 'Talab Kinare Khet', reported_area: 10, reported_unit: 'bigha', bigha_factor_used: 0.625, area_acres: 6.25, current_crop: 'Soybean' },
      { id: 'fld_04', farmer_id: 'f_03', village_id: 'v_03', field_name: 'Road Side Plot', reported_area: 5, reported_unit: 'bigha', bigha_factor_used: 0.6, area_acres: 3.0, current_crop: 'Soybean' },
      { id: 'fld_05', farmer_id: 'f_04', village_id: 'v_04', field_name: 'River Bend Farm', reported_area: 12, reported_unit: 'acre', bigha_factor_used: null, area_acres: 12.0, current_crop: 'Wheat' },
      { id: 'fld_06', farmer_id: 'f_05', village_id: 'v_07', field_name: 'Kuan Wala Khet', reported_area: 6, reported_unit: 'bigha', bigha_factor_used: 0.625, area_acres: 3.75, current_crop: 'Soybean' }
    ],
    bookings: [
      { id: 'bk_01', booking_code: 'BK-2601', farmer_id: 'f_01', farmer_name: 'Govind Patidar', farmer_phone: '+919826200101', village_id: 'v_01', field_id: 'fld_01', machine_type_id: 'mt_tr', group_id: 'grp_01', crop: 'Soybean', preferred_date: daysFromNow(0), status: 'in_progress', source: 'phone_call', billing_unit: 'hour', agreed_rate: 1000, estimated_units: 4, estimated_amount: 4000, assigned_machine_id: 'm_tr2', assigned_operator_id: 'op_01', scheduled_start: `${daysFromNow(0)}T08:00`, scheduled_end: `${daysFromNow(0)}T12:00`, created_at: new Date(Date.now() - 36 * 3600000).toISOString(), notes: 'Rotavator before soybean sowing' },
      { id: 'bk_02', booking_code: 'BK-2602', farmer_id: 'f_02', farmer_name: 'Shyamlal Verma', farmer_phone: '+919826200202', village_id: 'v_02', field_id: 'fld_03', machine_type_id: 'mt_sd', group_id: 'grp_02', crop: 'Soybean', preferred_date: daysFromNow(0), status: 'assigned', source: 'farmer_group', billing_unit: 'acre', agreed_rate: 900, estimated_units: 6.25, estimated_amount: 5625, assigned_machine_id: 'm_sd2', assigned_operator_id: 'op_02', scheduled_start: `${daysFromNow(0)}T10:00`, scheduled_end: `${daysFromNow(0)}T15:00`, created_at: new Date(Date.now() - 28 * 3600000).toISOString(), notes: 'Group rate 5% discount noted' },
      { id: 'bk_03', booking_code: 'BK-2603', farmer_id: 'f_03', farmer_name: 'Ratanlal Choudhary', farmer_phone: '+919826200303', village_id: 'v_03', field_id: 'fld_04', machine_type_id: 'mt_sd', group_id: null, crop: 'Soybean', preferred_date: daysFromNow(1), status: 'queued', source: 'whatsapp', billing_unit: 'acre', agreed_rate: 900, estimated_units: 3.0, estimated_amount: 2700, voice_note_summary: 'किसान ने कल सुबह बुवाई के लिए सीड ड्रिल माँगी है (3 एकड़)।', created_at: new Date(Date.now() - 18 * 3600000).toISOString(), notes: 'WhatsApp voice note received' },
      { id: 'bk_04', booking_code: 'BK-2604', farmer_id: 'f_04', farmer_name: 'Bhagwan Singh Thakur', farmer_phone: '+919826200404', village_id: 'v_04', field_id: 'fld_05', machine_type_id: 'mt_ch', group_id: null, crop: 'Wheat', preferred_date: daysFromNow(1), status: 'confirmed', source: 'phone_call', billing_unit: 'acre', agreed_rate: 2000, estimated_units: 12.0, estimated_amount: 24000, assigned_machine_id: 'm_ch1', assigned_operator_id: 'op_03', scheduled_start: `${daysFromNow(1)}T07:30`, scheduled_end: `${daysFromNow(1)}T16:30`, created_at: new Date(Date.now() - 48 * 3600000).toISOString(), notes: 'Ask about straw reaper after harvest' },
      { id: 'bk_05', booking_code: 'BK-2605', farmer_id: 'f_05', farmer_name: 'Kamlesh Sharma', farmer_phone: '+919826200505', village_id: 'v_07', field_id: 'fld_06', machine_type_id: 'mt_tr', group_id: null, crop: 'Soybean', preferred_date: daysFromNow(2), status: 'new', source: 'missed_call', billing_unit: 'hour', agreed_rate: 1000, estimated_units: 3, estimated_amount: 3000, created_at: new Date(Date.now() - 5 * 3600000).toISOString(), notes: 'Missed call logged — callback pending' },
      { id: 'bk_06', booking_code: 'BK-2606', farmer_id: 'f_06', farmer_name: 'Narayan Das Bairagi', farmer_phone: '+919826200606', village_id: 'v_08', field_id: null, machine_type_id: 'mt_sd', group_id: null, crop: 'Soybean', preferred_date: daysFromNow(1), status: 'queued', source: 'walk_in', billing_unit: 'acre', agreed_rate: 900, estimated_units: 4.5, estimated_amount: 4050, created_at: new Date(Date.now() - 12 * 3600000).toISOString(), notes: 'Walk-in office booking' }
    ],
    jobs: [
      { id: 'job_01', booking_id: 'bk_01', machine_id: 'm_tr2', operator_id: 'op_01', job_date: daysFromNow(0), start_hour_meter: 1861.5, end_hour_meter: 1865.0, idle_hours: 0.5, billable_hours: 3.0, charge_idle_approved: false, area_completed_acres: 4.2, diesel_liters: 16.5, status: 'in_progress', photo_attached: false, farmer_confirmed: false, operator_notes: 'Field slightly wet near canal bund; 30 min idle noted separately.' },
      { id: 'job_02', booking_id: 'bk_04', machine_id: 'm_ch1', operator_id: 'op_03', job_date: daysFromNow(-2), start_hour_meter: 932.0, end_hour_meter: 940.0, idle_hours: 0, billable_hours: 8.0, charge_idle_approved: false, area_completed_acres: 12.0, diesel_liters: 68.0, status: 'completed', photo_attached: true, farmer_confirmed: true, straw_reaper_requested: true, operator_notes: 'Harvest completed cleanly; farmer asked for straw reaper follow-up.' }
    ],
    fuel_logs: [
      { id: 'fl_01', machine_id: 'm_tr2', job_id: 'job_01', operator_id: 'op_01', filling_date: daysFromNow(0), liters: 35, rate_per_liter: 93.5, total_cost: 3272.5, hour_meter_reading: 1861.5, vendor_name: 'HP Pump Sanwer' },
      { id: 'fl_02', machine_id: 'm_ch1', job_id: 'job_02', operator_id: 'op_03', filling_date: daysFromNow(-2), liters: 80, rate_per_liter: 93.5, total_cost: 7480, hour_meter_reading: 932.0, vendor_name: 'IndianOil Kshipra' },
      { id: 'fl_03', machine_id: 'm_tr1', job_id: null, operator_id: 'op_04', filling_date: daysFromNow(-4), liters: 45, rate_per_liter: 93.0, total_cost: 4185, hour_meter_reading: 1410.0, vendor_name: 'HP Pump Sanwer' },
      { id: 'fl_04', machine_id: 'm_tr3', job_id: null, operator_id: 'op_05', filling_date: daysFromNow(-6), liters: 40, rate_per_liter: 93.0, total_cost: 3720, hour_meter_reading: 878.0, vendor_name: 'Bharat Petroleum Hatod' }
    ],
    tools: [
      { id: 't_01', tool_code: 'TL-BS-01', name_en: 'Battery Sprayer 16L #1', name_hi: 'बैटरी स्प्रेयर 16L #1', category: 'battery_sprayer', daily_rate: 300, deposit_required: 1000, late_fee_per_day: 150, condition: 'good', status: 'available' },
      { id: 't_02', tool_code: 'TL-BS-02', name_en: 'Battery Sprayer 16L #2', name_hi: 'बैटरी स्प्रेयर 16L #2', category: 'battery_sprayer', daily_rate: 300, deposit_required: 1000, late_fee_per_day: 150, condition: 'good', status: 'checked_out' },
      { id: 't_03', tool_code: 'TL-BS-03', name_en: 'Battery Sprayer 16L #3', name_hi: 'बैटरी स्प्रेयर 16L #3', category: 'battery_sprayer', daily_rate: 300, deposit_required: 1000, late_fee_per_day: 150, condition: 'good', status: 'available' },
      { id: 't_04', tool_code: 'TL-WP-01', name_en: 'Honda Water Pump 3HP #1', name_hi: 'वॉटर पंप 3HP #1', category: 'water_pump', daily_rate: 300, deposit_required: 1000, late_fee_per_day: 150, condition: 'good', status: 'available' },
      { id: 't_05', tool_code: 'TL-WP-02', name_en: 'Honda Water Pump 3HP #2', name_hi: 'वॉटर पंप 3HP #2', category: 'water_pump', daily_rate: 300, deposit_required: 1000, late_fee_per_day: 150, condition: 'fair', status: 'available' }
    ],
    tool_checkouts: [
      { id: 'tc_01', tool_id: 't_02', farmer_id: 'f_05', checkout_date: daysFromNow(-4), expected_return_date: daysFromNow(-1), daily_rate_snapshot: 300, deposit_amount: 1000, condition_out: 'good', status: 'overdue', notes: '1 day overdue — call Kamlesh for return' }
    ],
    tool_returns: [],
    maintenance_records: [
      { id: 'mr_01', machine_id: 'm_tr8', service_type: '250-Hour Engine Oil & Filter Service', service_date: daysFromNow(-1), hour_meter_at_service: 2710, next_service_due_hours: 2960, mechanic_name: 'Salim Mechanic', mechanic_phone: '+919826400111', labor_cost: 1200, parts_cost: 3450, total_cost: 4650, notes: 'Oil filter + 15W-40 engine oil replaced' },
      { id: 'mr_02', machine_id: 'm_ch1', service_type: 'Pre-Season Harvester Belt Check', service_date: daysFromNow(-10), hour_meter_at_service: 910, next_service_due_hours: 1110, mechanic_name: 'Indore Agri Workshop', mechanic_phone: '+919826400222', labor_cost: 1800, parts_cost: 2850, total_cost: 4650, notes: 'Replaced 3 V-belts' }
    ],
    breakdown_reports: [
      { id: 'br_01', machine_id: 'm_tr4', reported_by_operator_id: 'op_04', reported_at: new Date(Date.now() - 8 * 3600000).toISOString(), severity: 'high', symptom: 'Hydraulic lift cylinder seal leakage near Sanwer', location_note: 'Sanwer Road', mechanic_name: 'Salim Mechanic', mechanic_phone: '+919826400111', status: 'under_repair', repair_cost: 0, resolution_notes: 'Spare seal ordered from Indore Tractor Parts' }
    ],
    spare_parts: [
      { id: 'sp_01', part_code: 'SP-BLD-01', name: 'Rotavator L-Type Blade Set', category: 'rotavator', unit: 'set', stock_qty: 12, min_stock_qty: 4, unit_cost: 2400, supplier_name: 'Malwa Agri Spares', supplier_phone: '+919826501122' },
      { id: 'sp_02', part_code: 'SP-FLT-02', name: 'Tractor Engine Oil Filter', category: 'engine', unit: 'pcs', stock_qty: 3, min_stock_qty: 5, unit_cost: 380, supplier_name: 'Indore Tractor Parts', supplier_phone: '+919826501133' },
      { id: 'sp_03', part_code: 'SP-BLT-03', name: 'Combine V-Belt B-68', category: 'harvester', unit: 'pcs', stock_qty: 2, min_stock_qty: 4, unit_cost: 950, supplier_name: 'Patel Harvester Hub', supplier_phone: '+919826501144' },
      { id: 'sp_04', part_code: 'SP-OIL-04', name: '15W-40 Engine Oil', category: 'lubricant', unit: 'liter', stock_qty: 45, min_stock_qty: 20, unit_cost: 320, supplier_name: 'Indore Tractor Parts', supplier_phone: '+919826501133' },
      { id: 'sp_05', part_code: 'SP-NOZ-05', name: 'Sprayer Brass Nozzle Kit', category: 'tools', unit: 'kit', stock_qty: 8, min_stock_qty: 3, unit_cost: 180, supplier_name: 'Malwa Agri Spares', supplier_phone: '+919826501122' }
    ],
    farmer_ledger: [
      { id: 'lg_01', farmer_id: 'f_01', entry_date: daysFromNow(-15), entry_type: 'job_charge', description_en: 'Tractor + Rotavator (5 hrs @ ₹1,000)', description_hi: 'ट्रैक्टर + रोटावेटर (5 घंटे @ ₹1,000)', debit: 5000, credit: 0 },
      { id: 'lg_02', farmer_id: 'f_01', entry_date: daysFromNow(-10), entry_type: 'payment', description_en: 'UPI Payment (Ref: 42318902)', description_hi: 'UPI भुगतान (संदर्भ: 42318902)', debit: 0, credit: 3000 },
      { id: 'lg_03', farmer_id: 'f_02', entry_date: daysFromNow(-12), entry_type: 'job_charge', description_en: 'Seed Drill (6 acres @ ₹900)', description_hi: 'सीड ड्रिल बुवाई (6 एकड़ @ ₹900)', debit: 5400, credit: 0 },
      { id: 'lg_04', farmer_id: 'f_03', entry_date: daysFromNow(-18), entry_type: 'job_charge', description_en: 'Tractor + Rotavator (3.5 hrs @ ₹1,000)', description_hi: 'ट्रैक्टर + रोटावेटर (3.5 घंटे @ ₹1,000)', debit: 3500, credit: 0 },
      { id: 'lg_05', farmer_id: 'f_03', entry_date: daysFromNow(-14), entry_type: 'payment', description_en: 'Cash Partial Payment', description_hi: 'नकद आंशिक भुगतान', debit: 0, credit: 1500 },
      { id: 'lg_06', farmer_id: 'f_04', entry_date: daysFromNow(-2), entry_type: 'job_charge', description_en: 'Combine Harvester (12 acres @ ₹2,000)', description_hi: 'कंबाइन हार्वेस्टर कटाई (12 एकड़ @ ₹2,000)', debit: 24000, credit: 0 },
      { id: 'lg_07', farmer_id: 'f_04', entry_date: daysFromNow(-1), entry_type: 'payment', description_en: 'UPI Advance', description_hi: 'UPI अग्रिम भुगतान', debit: 0, credit: 10000 },
      { id: 'lg_08', farmer_id: 'f_05', entry_date: daysFromNow(-4), entry_type: 'tool_charge', description_en: 'Battery Sprayer Checkout (₹300/day)', description_hi: 'बैटरी स्प्रेयर किराया (₹300/दिन)', debit: 900, credit: 0 }
    ],
    invoices: [
      { id: 'inv_01', invoice_number: 'DH-26-001', farmer_id: 'f_04', booking_id: 'bk_04', issue_date: daysFromNow(-2), due_date: daysFromNow(12), total_amount: 24000, paid_amount: 10000, status: 'partially_paid' },
      { id: 'inv_02', invoice_number: 'DH-26-002', farmer_id: 'f_01', booking_id: null, issue_date: daysFromNow(-15), due_date: daysFromNow(0), total_amount: 5000, paid_amount: 3000, status: 'partially_paid' },
      { id: 'inv_03', invoice_number: 'DH-26-003', farmer_id: 'f_02', booking_id: null, issue_date: daysFromNow(-12), due_date: daysFromNow(3), total_amount: 5400, paid_amount: 0, status: 'overdue' }
    ],
    loans: [
      { id: 'ln_01', machine_id: 'm_tr1', lender_name: 'HDFC Bank Agri Loan', account_ref: 'AG-882910', principal_amount: 720000, interest_rate_pct: 9.25, emi_amount: 18450, due_day_of_month: 5, next_due_date: daysFromNow(4), paid_count: 14, tenure_months: 48, status: 'active' },
      { id: 'ln_02', machine_id: 'm_ch2', lender_name: 'SBI Tractor & Harvester Finance', account_ref: 'SB-441029', principal_amount: 1440000, interest_rate_pct: 8.9, emi_amount: 29800, due_day_of_month: 10, next_due_date: daysFromNow(9), paid_count: 6, tenure_months: 60, status: 'active' }
    ],
    subsidy_claims: [
      { id: 'sub_01', machine_id: 'm_ch2', scheme_name: 'SMAM Agricultural Mechanization Subsidy (40%)', application_ref: 'MP-SMAM-2026-IND-0482', purchase_cost: 2400000, claim_percent: 40, claimed_amount: 960000, received_amount: 0, status: 'under_verification', submitted_date: '2026-04-12', document_count: 4, notes: 'Physical inspection by District Agriculture Office, Indore pending. Do not treat as approved until sanction letter arrives.' }
    ],
    rainfall_records: [
      { id: 'rn_01', recorded_date: daysFromNow(-6), village_id: 'v_01', rainfall_mm: 18 },
      { id: 'rn_02', recorded_date: daysFromNow(-4), village_id: 'v_02', rainfall_mm: 32 },
      { id: 'rn_03', recorded_date: daysFromNow(-2), village_id: 'v_01', rainfall_mm: 54 },
      { id: 'rn_04', recorded_date: daysFromNow(-1), village_id: 'v_03', rainfall_mm: 24 }
    ],
    notifications: [
      { id: 'nt_01', category: 'breakdown', title_en: 'Breakdown reported: TR-04 (Sonalika DI 750)', title_hi: 'ब्रेकडाउन रिपोर्ट: TR-04 (सोनालिका DI 750)', body_en: 'Hydraulic seal leakage near Sanwer. Machine locked unavailable.', body_hi: 'सांवेर रोड पर हाइड्रोलिक सील लीकेज। मशीन अनुपलब्ध कर दी गई है।', is_read: false, created_at: new Date(Date.now() - 8 * 3600000).toISOString() },
      { id: 'nt_02', category: 'tool_overdue', title_en: 'Small tool overdue: Battery Sprayer #2', title_hi: 'औज़ार वापसी में देरी: बैटरी स्प्रेयर #2', body_en: 'Kamlesh Sharma (Betma) — 1 day overdue. Deposit ₹1,000 held.', body_hi: 'कमलेश शर्मा (बेटमा) — 1 दिन देरी। ₹1,000 जमा राशि सुरक्षित है।', is_read: false, created_at: new Date(Date.now() - 6 * 3600000).toISOString() },
      { id: 'nt_03', category: 'straw_reaper', title_en: 'Straw reaper follow-up requested', title_hi: 'स्ट्रॉ रीपर फॉलो-अप अनुरोध', body_en: 'Bhagwan Singh Thakur (Kshipra) requested straw reaper after 12-acre wheat harvest.', body_hi: 'भगवान सिंह ठाकुर (क्षिप्रा) ने 12 एकड़ कटाई के बाद स्ट्रॉ रीपर माँगा है।', is_read: false, created_at: new Date(Date.now() - 4 * 3600000).toISOString() },
      { id: 'nt_04', category: 'emi_due', title_en: 'Upcoming Tractor EMI in 4 days', title_hi: '4 दिनों में ट्रैक्टर EMI देय', body_en: 'HDFC Agri Loan (TR-01): ₹18,450 due soon.', body_hi: 'HDFC एग्री लोन (TR-01): ₹18,450 जल्द देय।', is_read: true, created_at: new Date(Date.now() - 12 * 3600000).toISOString() }
    ],
    audit_logs: [
      { id: 'au_01', actor_name: 'Owner / Admin', action: 'SYSTEM_SEED', entity_type: 'demo', reason: 'Initialized Dharti Agri Rentals demo dataset', created_at: new Date(Date.now() - 24 * 3600000).toISOString() }
    ],
    // Representative timeline events & GPS points strictly for clearly labeled DEMO MODE
    job_timeline_events: [
      { id: 'te_01', booking_id: 'bk_01', job_id: 'job_01', event_type: 'request_received', title_en: 'Booking Request Received', title_hi: 'बुकिंग अनुरोध प्राप्त हुआ', notes: 'Phone call from Sanwer', event_time: new Date(Date.now() - 36 * 3600000).toISOString() },
      { id: 'te_02', booking_id: 'bk_01', job_id: 'job_01', event_type: 'under_review', title_en: 'Booking Under Review', title_hi: 'बुकिंग की जाँच चल रही है', event_time: new Date(Date.now() - 34 * 3600000).toISOString() },
      { id: 'te_03', booking_id: 'bk_01', job_id: 'job_01', event_type: 'booking_confirmed', title_en: 'Booking Confirmed', title_hi: 'बुकिंग की पुष्टि हो गई', event_time: new Date(Date.now() - 32 * 3600000).toISOString() },
      { id: 'te_04', booking_id: 'bk_01', job_id: 'job_01', event_type: 'operator_assigned', title_en: 'Operator Assigned', title_hi: 'ऑपरेटर तय हो गया', notes: 'Ramesh Patidar (OP-01)', event_time: new Date(Date.now() - 28 * 3600000).toISOString() },
      { id: 'te_05', booking_id: 'bk_01', job_id: 'job_01', event_type: 'machine_assigned', title_en: 'Machine Assigned', title_hi: 'मशीन तय हो गई', notes: 'John Deere 5310 (TR-02)', event_time: new Date(Date.now() - 27 * 3600000).toISOString() },
      { id: 'te_06', booking_id: 'bk_01', job_id: 'job_01', event_type: 'job_scheduled', title_en: 'Job Scheduled', title_hi: 'काम का समय तय हुआ', notes: 'Morning slot 08:00 AM', event_time: new Date(Date.now() - 26 * 3600000).toISOString() },
      { id: 'te_07', booking_id: 'bk_01', job_id: 'job_01', event_type: 'journey_started', title_en: 'Operator Started Journey', title_hi: 'ऑपरेटर रवाना हुआ', event_time: new Date(Date.now() - 120 * 60000).toISOString() },
      { id: 'te_08', booking_id: 'bk_01', job_id: 'job_01', event_type: 'on_the_way', title_en: 'Machine On The Way', title_hi: 'मशीन रास्ते में है', event_time: new Date(Date.now() - 95 * 60000).toISOString() },
      { id: 'te_09', booking_id: 'bk_01', job_id: 'job_01', event_type: 'reached_village', title_en: 'Reached Village', title_hi: 'गाँव पहुँच गई', notes: 'Sanwer village entry', event_time: new Date(Date.now() - 70 * 60000).toISOString() },
      { id: 'te_10', booking_id: 'bk_01', job_id: 'job_01', event_type: 'reached_field', title_en: "Reached Farmer's Field", title_hi: 'किसान के खेत पर पहुँची', event_time: new Date(Date.now() - 60 * 60000).toISOString() },
      { id: 'te_11', booking_id: 'bk_01', job_id: 'job_01', event_type: 'work_started', title_en: 'Field Work Started', title_hi: 'खेत में काम शुरू हुआ', event_time: new Date(Date.now() - 50 * 60000).toISOString() },
      { id: 'te_20', booking_id: 'bk_02', job_id: null, event_type: 'request_received', title_en: 'Booking Request Received', title_hi: 'बुकिंग अनुरोध प्राप्त हुआ', event_time: new Date(Date.now() - 28 * 3600000).toISOString() },
      { id: 'te_21', booking_id: 'bk_02', job_id: null, event_type: 'booking_confirmed', title_en: 'Booking Confirmed', title_hi: 'बुकिंग की पुष्टि हो गई', event_time: new Date(Date.now() - 20 * 3600000).toISOString() },
      { id: 'te_22', booking_id: 'bk_02', job_id: null, event_type: 'operator_assigned', title_en: 'Operator Assigned', title_hi: 'ऑपरेटर तय हो गया', notes: 'Suresh Verma (OP-02)', event_time: new Date(Date.now() - 18 * 3600000).toISOString() },
      { id: 'te_23', booking_id: 'bk_02', job_id: null, event_type: 'machine_assigned', title_en: 'Machine Assigned', title_hi: 'मशीन तय हो गई', notes: 'Multi-Crop Seed Drill 02 (SD-02)', event_time: new Date(Date.now() - 17 * 3600000).toISOString() },
      { id: 'te_24', booking_id: 'bk_02', job_id: null, event_type: 'job_scheduled', title_en: 'Job Scheduled', title_hi: 'काम का समय तय हुआ', event_time: new Date(Date.now() - 16 * 3600000).toISOString() },
      { id: 'te_30', booking_id: 'bk_04', job_id: 'job_02', event_type: 'request_received', title_en: 'Booking Request Received', title_hi: 'बुकिंग अनुरोध प्राप्त हुआ', event_time: new Date(Date.now() - 72 * 3600000).toISOString() },
      { id: 'te_31', booking_id: 'bk_04', job_id: 'job_02', event_type: 'booking_confirmed', title_en: 'Booking Confirmed', title_hi: 'बुकिंग की पुष्टि हो गई', event_time: new Date(Date.now() - 60 * 3600000).toISOString() },
      { id: 'te_32', booking_id: 'bk_04', job_id: 'job_02', event_type: 'work_completed', title_en: 'Field Work Completed', title_hi: 'खेत का काम पूरा हुआ', event_time: new Date(Date.now() - 24 * 3600000).toISOString() },
      { id: 'te_33', booking_id: 'bk_04', job_id: 'job_02', event_type: 'farmer_confirmed', title_en: 'Farmer Confirmation', title_hi: 'किसान की पुष्टि हुई', event_time: new Date(Date.now() - 22 * 3600000).toISOString() },
      { id: 'te_34', booking_id: 'bk_04', job_id: 'job_02', event_type: 'invoice_generated', title_en: 'Invoice Generated', title_hi: 'बिल तैयार हुआ', notes: 'DH-26-001 (₹24,000)', event_time: new Date(Date.now() - 20 * 3600000).toISOString() }
    ],
    gps_tracking_points: [
      { id: 'gps_01', machine_id: 'm_tr2', job_id: 'job_01', operator_id: 'op_01', latitude: 22.9585, longitude: 75.8288, accuracy_meters: 14, speed_kmph: 18, source: 'demo', recorded_at: new Date(Date.now() - 10 * 60000).toISOString() }
    ],
    monthly_metrics: [
      { month: 'Jun', revenue: 142000, diesel: 38000, maintenance: 11500, bookings: 26 },
      { month: 'Jul', revenue: 268000, diesel: 74000, maintenance: 18200, bookings: 52 },
      { month: 'Aug', revenue: 215000, diesel: 59000, maintenance: 14000, bookings: 41 },
      { month: 'Sep', revenue: 188000, diesel: 48000, maintenance: 9800, bookings: 33 },
      { month: 'Oct', revenue: 312000, diesel: 82000, maintenance: 24500, bookings: 58 },
      { month: 'Nov', revenue: 294000, diesel: 76000, maintenance: 16300, bookings: 55 }
    ]
  };
}

export function loadDemoState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return createInitialDemoState();
    const parsed = JSON.parse(raw);
    if (!parsed || !parsed.machines || !parsed.farmers) return createInitialDemoState();
    if (!Array.isArray(parsed.job_timeline_events)) {
      const fresh = createInitialDemoState();
      parsed.job_timeline_events = fresh.job_timeline_events;
    }
    if (!Array.isArray(parsed.gps_tracking_points)) {
      const fresh = createInitialDemoState();
      parsed.gps_tracking_points = fresh.gps_tracking_points;
    }
    return parsed;
  } catch {
    return createInitialDemoState();
  }
}

export function saveDemoState(state) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota issues
  }
}

export function resetDemoState() {
  const fresh = createInitialDemoState();
  saveDemoState(fresh);
  return fresh;
}
