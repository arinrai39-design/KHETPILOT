-- KHETPILOT — Representative Seed Data (Dharti Agri Rentals, Indore MP)
-- Run AFTER migrations 000001 and 000002.
-- Note: Safe to run multiple times for idempotent catalog records.

-- 1. Seasons
insert into public.seasons (name, name_hi, crop_focus, start_date, end_date, is_active) values
  ('Kharif 2026', 'खरीफ 2026 (सोयाबीन)', 'Soybean', '2026-06-15', '2026-10-31', true),
  ('Rabi 2026-27', 'रबी 2026-27 (गेहूँ)', 'Wheat', '2026-11-01', '2027-04-15', false)
on conflict (name) do nothing;

-- 2. Machine Types & Exact Problem-Statement Rates
insert into public.machine_types (slug, name_en, name_hi, billing_unit, inclusions_en, inclusions_hi, service_interval_hours) values
  ('tractor_rotavator', 'Tractor + Rotavator', 'ट्रैक्टर + रोटावेटर', 'hour', 'Tractor, rotavator, operator & diesel included', 'ट्रैक्टर, रोटावेटर, ऑपरेटर और डीज़ल शामिल', 250),
  ('seed_drill', 'Seed Drill', 'सीड ड्रिल (बुवाई मशीन)', 'acre', 'Seed drill, tractor & operator included', 'सीड ड्रिल, ट्रैक्टर और ऑपरेटर शामिल', 200),
  ('combine_harvester', 'Combine Harvester', 'कंबाइन हार्वेस्टर (कटाई)', 'acre', 'Combine harvester & operator included', 'कंबाइन हार्वेस्टर और ऑपरेटर शामिल', 200),
  ('straw_reaper', 'Straw Reaper', 'स्ट्रॉ रीपर (भूसा मशीन)', 'acre', 'Straw reaper, tractor & operator included', 'स्ट्रॉ रीपर, ट्रैक्टर और ऑपरेटर शामिल', 200)
on conflict (slug) do nothing;

insert into public.machine_rates (machine_type_id, rate_amount, deposit_amount, effective_from, is_current)
select id,
  case slug
    when 'tractor_rotavator' then 1000.00
    when 'seed_drill' then 900.00
    when 'combine_harvester' then 2000.00
    when 'straw_reaper' then 1200.00
  end,
  0,
  '2026-06-01',
  true
from public.machine_types
where not exists (
  select 1 from public.machine_rates mr where mr.machine_type_id = machine_types.id and mr.is_current = true
);

-- 3. 12 Representative Indore-area Villages (expandable up to 40+)
insert into public.villages (name, name_hi, district, bigha_to_acre_factor, travel_time_mins, distance_km, group_discount_pct) values
  ('Sanwer', 'सांवेर', 'Indore', 0.6250, 20, 12.0, 5.0),
  ('Depalpur', 'देपालपुर', 'Indore', 0.6250, 35, 22.0, 5.0),
  ('Hatod', 'हातोद', 'Indore', 0.6000, 22, 14.5, 3.0),
  ('Kshipra', 'क्षिप्रा', 'Indore', 0.6250, 28, 18.0, 4.0),
  ('Mhowgaon', 'महूगांव', 'Indore', 0.5800, 40, 26.0, 5.0),
  ('Manglia', 'मांगलिया', 'Indore', 0.6250, 25, 16.0, 0.0),
  ('Betma', 'बेटमा', 'Indore', 0.6250, 32, 20.5, 5.0),
  ('Kampel', 'कम्पेल', 'Indore', 0.6000, 30, 19.0, 3.0),
  ('Khudel', 'खुड़ैल', 'Indore', 0.6250, 24, 15.0, 0.0),
  ('Gautampura', 'गौतमपुरा', 'Indore', 0.6250, 45, 31.0, 6.0),
  ('Rau', 'राऊ', 'Indore', 0.6000, 18, 10.5, 0.0),
  ('Simrol', 'सिमरोल', 'Indore', 0.5800, 38, 24.0, 4.0)
on conflict (name) do nothing;

-- 4. Fleet Inventory: 8 Tractors, 5 Seed Drills, 2 Combine Harvesters, 2 Straw Reapers
insert into public.machines (machine_type_id, asset_code, name, registration_number, model_year, current_hour_meter, last_service_hour_meter, next_service_due_hours, status)
select mt.id, v.code, v.name, v.reg, v.yr, v.hrs, v.last_srv, v.next_srv, v.st::public.machine_status
from (values
  ('tractor_rotavator', 'TR-01', 'Mahindra Arjun Novo 605 (TR-01)', 'MP-09-AB-1101', 2023, 1420.5, 1250, 1500, 'available'),
  ('tractor_rotavator', 'TR-02', 'John Deere 5310 (TR-02)', 'MP-09-AB-1102', 2022, 1865.0, 1700, 1950, 'in_use'),
  ('tractor_rotavator', 'TR-03', 'Swaraj 855 FE (TR-03)', 'MP-09-AB-1103', 2024, 890.0, 750, 1000, 'available'),
  ('tractor_rotavator', 'TR-04', 'Sonalika DI 750 III (TR-04)', 'MP-09-AB-1104', 2021, 2248.0, 2000, 2250, 'maintenance'),
  ('tractor_rotavator', 'TR-05', 'Massey Ferguson 9500 (TR-05)', 'MP-09-AB-1105', 2023, 1180.0, 1000, 1250, 'available'),
  ('tractor_rotavator', 'TR-06', 'Mahindra Yuvo 575 (TR-06)', 'MP-09-AB-1106', 2022, 1640.0, 1500, 1750, 'assigned'),
  ('tractor_rotavator', 'TR-07', 'John Deere 5050D (TR-07)', 'MP-09-AB-1107', 2024, 620.0, 500, 750, 'available'),
  ('tractor_rotavator', 'TR-08', 'Swaraj 744 XT (TR-08)', 'MP-09-AB-1108', 2020, 2710.0, 2500, 2750, 'available'),
  ('seed_drill', 'SD-01', 'Zero-Till Seed Drill SD-01', null, 2023, 520.0, 400, 600, 'available'),
  ('seed_drill', 'SD-02', 'Multi-Crop Seed Drill SD-02', null, 2022, 680.0, 600, 800, 'in_use'),
  ('seed_drill', 'SD-03', 'Multi-Crop Seed Drill SD-03', null, 2023, 490.0, 400, 600, 'available'),
  ('seed_drill', 'SD-04', 'Soybean Planter SD-04', null, 2024, 310.0, 200, 400, 'available'),
  ('seed_drill', 'SD-05', 'Heavy Seed Drill SD-05', null, 2021, 790.0, 600, 800, 'available'),
  ('combine_harvester', 'CH-01', 'Kartar 4000 Combine (CH-01)', 'MP-09-CH-2201', 2022, 940.0, 800, 1000, 'available'),
  ('combine_harvester', 'CH-02', 'Preet 987 Combine (CH-02)', 'MP-09-CH-2202', 2025, 285.0, 200, 400, 'available'),
  ('straw_reaper', 'SR-01', 'Fieldking Straw Reaper (SR-01)', null, 2023, 410.0, 400, 600, 'available'),
  ('straw_reaper', 'SR-02', 'Dashmesh Straw Reaper (SR-02)', null, 2024, 195.0, 0, 200, 'available')
) as v(slug, code, name, reg, yr, hrs, last_srv, next_srv, st)
join public.machine_types mt on mt.slug = v.slug
on conflict (asset_code) do nothing;

-- 5. 10 Machine Operators
insert into public.operators (operator_code, full_name, phone, license_number, daily_wage, skills, is_available) values
  ('OP-01', 'Ramesh Patidar', '+919826100101', 'MP09-2019-44101', 700, array['tractor_rotavator','seed_drill'], true),
  ('OP-02', 'Suresh Verma', '+919826100102', 'MP09-2020-44102', 650, array['tractor_rotavator','seed_drill'], true),
  ('OP-03', 'Dinesh Chouhan', '+919826100103', 'MP09-2018-44103', 850, array['combine_harvester','straw_reaper'], true),
  ('OP-04', 'Mahesh Yadav', '+919826100104', 'MP09-2021-44104', 650, array['tractor_rotavator'], true),
  ('OP-05', 'Kailash Malviya', '+919826100105', 'MP09-2019-44105', 700, array['tractor_rotavator','straw_reaper'], true),
  ('OP-06', 'Vikram Rathore', '+919826100106', 'MP09-2020-44106', 850, array['combine_harvester'], true),
  ('OP-07', 'Santosh Prajapati', '+919826100107', 'MP09-2022-44107', 650, array['tractor_rotavator','seed_drill'], true),
  ('OP-08', 'Mukesh Solanki', '+919826100108', 'MP09-2021-44108', 650, array['tractor_rotavator','seed_drill'], true),
  ('OP-09', 'Rajesh Tiwari', '+919826100109', 'MP09-2019-44109', 700, array['tractor_rotavator','straw_reaper'], true),
  ('OP-10', 'Harish Patel', '+919826100110', 'MP09-2023-44110', 650, array['tractor_rotavator'], true)
on conflict (operator_code) do nothing;

-- 6. Small Tools (₹300/day, ₹1,000 refundable deposit)
insert into public.tools (tool_code, name_en, name_hi, category, daily_rate, deposit_required, late_fee_per_day, condition, status) values
  ('TL-BS-01', 'Battery Sprayer 16L #1', 'बैटरी स्प्रेयर 16L #1', 'battery_sprayer', 300, 1000, 150, 'good', 'available'),
  ('TL-BS-02', 'Battery Sprayer 16L #2', 'बैटरी स्प्रेयर 16L #2', 'battery_sprayer', 300, 1000, 150, 'good', 'checked_out'),
  ('TL-BS-03', 'Battery Sprayer 16L #3', 'बैटरी स्प्रेयर 16L #3', 'battery_sprayer', 300, 1000, 150, 'good', 'available'),
  ('TL-WP-01', 'Honda Water Pump 3HP #1', 'वॉटर पंप 3HP #1', 'water_pump', 300, 1000, 150, 'good', 'available'),
  ('TL-WP-02', 'Honda Water Pump 3HP #2', 'वॉटर पंप 3HP #2', 'water_pump', 300, 1000, 150, 'fair', 'available')
on conflict (tool_code) do nothing;

-- 7. Spare Parts Stock
insert into public.spare_parts (part_code, name, category, unit, stock_qty, min_stock_qty, unit_cost, supplier_name, supplier_phone) values
  ('SP-BLD-01', 'Rotavator L-Type Blade Set', 'rotavator', 'set', 12, 4, 2400, 'Malwa Agri Spares', '+919826501122'),
  ('SP-FLT-02', 'Tractor Engine Oil Filter', 'engine', 'pcs', 3, 5, 380, 'Indore Tractor Parts', '+919826501133'),
  ('SP-BLT-03', 'Combine V-Belt B-68', 'harvester', 'pcs', 2, 4, 950, 'Patel Harvester Hub', '+919826501144'),
  ('SP-OIL-04', '15W-40 Engine Oil', 'lubricant', 'liter', 45, 20, 320, 'Indore Tractor Parts', '+919826501133'),
  ('SP-NOZ-05', 'Sprayer Brass Nozzle Kit', 'tools', 'kit', 8, 3, 180, 'Malwa Agri Spares', '+919826501122')
on conflict (part_code) do nothing;

-- 8. 40% Combine Harvester Subsidy Claim Tracking (Preet 987)
insert into public.subsidy_claims (machine_id, scheme_name, application_ref, purchase_cost, claim_percent, claimed_amount, received_amount, status, submitted_date, notes)
select id, 'SMAM Agricultural Mechanization Subsidy (40%)', 'MP-SMAM-2026-IND-0482', 2400000.00, 40.00, 960000.00, 0.00, 'under_verification', '2026-04-12',
       'Verification inspection pending by District Agriculture Office, Indore. Do not mark approved until sanction letter is uploaded.'
from public.machines where asset_code = 'CH-02'
and not exists (select 1 from public.subsidy_claims where application_ref = 'MP-SMAM-2026-IND-0482');
