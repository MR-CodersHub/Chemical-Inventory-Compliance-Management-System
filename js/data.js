/**
 * ChemTrack — Core Domain Dataset, Compatibility Engine & localStorage State Sync
 * Powers Home, Inventory, Compliance, Login, Researcher Dashboard & Admin Command.
 */
(function (global) {
  'use strict';

  const STORAGE_KEY = 'chemtrack_v1_state';
  const SESSION_KEY = 'chemtrack_v1_session';
  const THEME_KEY = 'chemtrack_lab_theme';

  function isoOffsetDays(days) {
    const d = new Date(Date.now() + days * 86400000);
    return d.toISOString().slice(0, 10);
  }

  function isoTimestampHoursAgo(hours) {
    return new Date(Date.now() - hours * 3600000).toISOString();
  }

  function buildFullSds(c) {
    return [
      { num: 1, title: 'Identification', body: `Product: ${c.name} (${c.formula}) | CAS: ${c.cas} | Batch: ${c.batch}. Recommended Use: Laboratory synthesis, analytical chromatography, and industrial R&D reagent. Emergency Phone: +1-800-424-9300 (CHEMTREC 24/7).` },
      { num: 2, title: 'Hazard(s) Identification', body: `GHS Classification: ${c.hazardClass} (${c.signalWord}). Pictograms: ${c.ghsCodes.join(', ')}. Hazard Statements: ${c.hStatements}. Precautionary: Keep away from sparks/open flames; wear certified PPE.` },
      { num: 3, title: 'Composition / Ingredients', body: `Pure Substance: ${c.name} | Molecular Formula: ${c.formula} | Molecular Weight: ${c.mw} g/mol | Purity: ${c.purity} | CAS-No: ${c.cas}.` },
      { num: 4, title: 'First-Aid Measures', body: `Inhalation: Move to fresh air immediately; administer oxygen if breathing is difficult. Skin: Flush with copious water for 15+ minutes; remove contaminated clothing. Eyes: Irrigate with eyewash station >= 15 min. Ingestion: Do NOT induce vomiting; contact Poison Control.` },
      { num: 5, title: 'Fire-Fighting Measures', body: `Suitable Extinguishing Media: Dry chemical, CO2, alcohol-resistant foam. Avoid high-volume water jets on solvent fires. Firefighters must wear SCBA and full protective gear. Flash Point: ${c.flashPoint}.` },
      { num: 6, title: 'Accidental Release Measures', body: `Evacuate non-essential personnel. Eliminate ignition sources. Use ${c.spillKit} and non-sparking tools. Prevent entry into drains or surface waterways.` },
      { num: 7, title: 'Handling & Storage', body: `Handle strictly inside certified chemical fume hood (${c.ventilation}). Store in ${c.zoneName} (${c.zoneId}) at ${c.storageTemp}. Keep container tightly sealed and segregated from ${c.incompatibleWith}.` },
      { num: 8, title: 'Exposure Controls / PPE', body: `OSHA PEL / ACGIH TLV compliant ventilation. Hands: ${c.ppe.gloves}. Eyes: ${c.ppe.eyes}. Respiratory: ${c.ppe.respirator}. Body: Flame-resistant or chemical-impervious lab coat.` },
      { num: 9, title: 'Physical & Chemical Properties', body: `Appearance: ${c.appearance} | Boiling Point: ${c.boilingPoint} | Flash Point: ${c.flashPoint} | Molecular Weight: ${c.mw} g/mol | Density: ${c.density} g/cm3.` },
      { num: 10, title: 'Stability & Reactivity', body: `Stable under recommended storage conditions (${c.storageTemp}). Incompatible materials: ${c.incompatibleWith}. Hazardous decomposition: COx, NOx, or toxic acidic/organic fumes under fire.` },
      { num: 11, title: 'Toxicological Information', body: `Primary routes: Inhalation, dermal absorption, ocular contact. ${c.toxicityNote}` },
      { num: 12, title: 'Ecological Information', body: `Prevent uncontrolled environmental release. Neutralize and manifest aqueous/organic waste per EPA RCRA hazardous waste streams.` },
      { num: 13, title: 'Disposal Considerations', body: `Dispose via licensed EPA/REACH hazardous chemical waste contractor. Do not pour into municipal sinks. Container triple-rinse or incineration required.` },
      { num: 14, title: 'Transport Information', body: `DOT / IATA / IMDG Regulated Material. UN Number: ${c.unNumber} | Hazard Class: ${c.dotClass} | Packing Group: ${c.packingGroup}.` },
      { num: 15, title: 'Regulatory Information', body: `Listed on TSCA Inventory, EU REACH Registered, OSHA HazCom 2012 (29 CFR 1910.1200) compliant, SARA 311/312 reportable threshold monitored.` },
      { num: 16, title: 'Other Information', body: `SDS Revision: ${c.sdsRevision} | Verified By: ChemTrack Compliance Vault | Next Scheduled Review: ${isoOffsetDays(180)}.` }
    ];
  }

  const RAW_CHEMICALS = [
    {
      id: 'CHM-101',
      atomicTag: '01',
      symbol: 'Ac',
      name: 'Acetone (HPLC Grade)',
      formula: 'C3H6O',
      cas: '67-64-1',
      mw: '58.08',
      purity: '99.9%',
      category: 'Flammable Solvent',
      hazardClass: 'Flammable',
      signalWord: 'DANGER',
      ghsCodes: ['GHS02', 'GHS07'],
      hStatements: 'H225: Highly flammable liquid and vapor. H319: Causes serious eye irritation. H336: May cause drowsiness.',
      quantity: 42.5,
      capacity: 50,
      unit: 'L',
      zoneId: 'ZONE-A',
      zoneName: 'Flammable Bunker A-01',
      storageTemp: '15–20 CC',
      batch: 'CT-AC-8841',
      expiry: isoOffsetDays(214),
      boilingPoint: '56.0 °C',
      flashPoint: '-20 °C',
      density: '0.784',
      appearance: 'Clear colorless volatile liquid',
      unNumber: 'UN1090',
      dotClass: '3 (Flammable)',
      packingGroup: 'II',
      ventilation: 'Local Exhaust >= 100 fpm',
      spillKit: 'Vermiculite & Universal Solvent Absorbent',
      incompatibleWith: 'Strong oxidizers, nitric/sulfuric acid mixtures, chloroform + base',
      toxicityNote: 'Oral LD50 (Rat): 5,800 mg/kg. Defatting agent on prolonged dermal contact.',
      ppe: { gloves: 'Butyl Rubber (0.5mm)', eyes: 'Chemical Splash Goggles', respirator: 'Organic Vapor Cartridge (P100)' },
      sdsRevision: 'Rev 4.2 (2026)',
      sdsVerified: true
    },
    {
      id: 'CHM-102',
      atomicTag: '02',
      symbol: 'H2S',
      name: 'Sulfuric Acid (98%)',
      formula: 'H2SO4',
      cas: '7664-93-9',
      mw: '98.08',
      purity: '98.0%',
      category: 'Strong Acid',
      hazardClass: 'Corrosive',
      signalWord: 'DANGER',
      ghsCodes: ['GHS05'],
      hStatements: 'H290: May be corrosive to metals. H314: Causes severe skin burns and eye damage.',
      quantity: 18.0,
      capacity: 25,
      unit: 'L',
      zoneId: 'ZONE-C',
      zoneName: 'Acid Cabinet C-02',
      storageTemp: '18–22 °C',
      batch: 'CT-SA-4029',
      expiry: isoOffsetDays(18),
      boilingPoint: '337.0 °C',
      flashPoint: 'Non-flammable',
      density: '1.830',
      appearance: 'Dense clear oily liquid',
      unNumber: 'UN1830',
      dotClass: '8 (Corrosive)',
      packingGroup: 'II',
      ventilation: 'Acid-Rated Scrubbed Fume Hood',
      spillKit: 'Sodium Bicarbonate Acid Neutralizer',
      incompatibleWith: 'Strong bases, organic solvents, cyanides, azides, water (exothermic dilution)',
      toxicityNote: 'Highly exothermic dehydration reaction with tissue; severe inhalation mist hazard.',
      ppe: { gloves: 'Viton / Heavy Neoprene', eyes: 'Full Face Shield + Goggles', respirator: 'Acid Gas Cartridge' },
      sdsRevision: 'Rev 5.1 (2026)',
      sdsVerified: true
    },
    {
      id: 'CHM-103',
      atomicTag: '03',
      symbol: 'Bz',
      name: 'Benzene (Anhydrous)',
      formula: 'C6H6',
      cas: '71-43-2',
      mw: '78.11',
      purity: '99.8%',
      category: 'Flammable Solvent',
      hazardClass: 'Toxic',
      signalWord: 'DANGER',
      ghsCodes: ['GHS02', 'GHS07', 'GHS08'],
      hStatements: 'H225: Highly flammable. H340/H350: May cause genetic defects & cancer. H372: Organ damage via prolonged exposure.',
      quantity: 8.4,
      capacity: 20,
      unit: 'L',
      zoneId: 'ZONE-A',
      zoneName: 'Flammable Bunker A-04',
      storageTemp: '15–20 °C',
      batch: 'CT-BZ-1190',
      expiry: isoOffsetDays(9),
      boilingPoint: '80.1 °C',
      flashPoint: '-11 °C',
      density: '0.876',
      appearance: 'Clear aromatic volatile liquid',
      unNumber: 'UN1114',
      dotClass: '3 (Flammable)',
      packingGroup: 'II',
      ventilation: 'Certified Carcinogen Containment Hood',
      spillKit: 'Activated Carbon & Hydrocarbon Pads',
      incompatibleWith: 'Strong oxidizers, halogens, nitric acid, peroxides',
      toxicityNote: 'OSHA Regulated Carcinogen (29 CFR 1910.1028). Action level 0.5 ppm TWA.',
      ppe: { gloves: 'Viton Laminate (Double-Gloved)', eyes: 'Sealed Indirect-Vent Goggles', respirator: 'Supplied Air / OV-P100' },
      sdsRevision: 'Rev 6.0 (2026)',
      sdsVerified: true
    },
    {
      id: 'CHM-104',
      atomicTag: '04',
      symbol: 'H2O2',
      name: 'Hydrogen Peroxide (30%)',
      formula: 'H2O2',
      cas: '7722-84-1',
      mw: '34.01',
      purity: '30.0%',
      category: 'Oxidizer',
      hazardClass: 'Oxidizer',
      signalWord: 'DANGER',
      ghsCodes: ['GHS03', 'GHS05', 'GHS07'],
      hStatements: 'H272: May intensify fire; oxidizer. H302: Harmful if swallowed. H318: Causes serious eye damage.',
      quantity: 14.2,
      capacity: 20,
      unit: 'L',
      zoneId: 'ZONE-B',
      zoneName: 'Oxidizer Vault B-03',
      storageTemp: '2–8 °C',
      batch: 'CT-HP-7721',
      expiry: isoOffsetDays(26),
      boilingPoint: '108.0 °C',
      flashPoint: 'Non-flammable (Oxidizer)',
      density: '1.110',
      appearance: 'Clear aqueous liquid (vented cap)',
      unNumber: 'UN2014',
      dotClass: '5.1 (Oxidizer)',
      packingGroup: 'II',
      ventilation: 'Dedicated Vented Oxidizer Enclosure',
      spillKit: 'Inert Silica Absorbent (No Organics)',
      incompatibleWith: 'Flammable organics, acetone (TATP explosion risk!), metals, reducing agents',
      toxicityNote: 'Decomposes exothermically releasing O2 pressure if contaminated with trace metals.',
      ppe: { gloves: 'Nitrile / Neoprene', eyes: 'Face Shield + Chemical Goggles', respirator: 'Mist / P100 if aerosolized' },
      sdsRevision: 'Rev 3.8 (2026)',
      sdsVerified: true
    },
    {
      id: 'CHM-105',
      atomicTag: '05',
      symbol: 'Et',
      name: 'Ethanol (200 Proof)',
      formula: 'C2H5OH',
      cas: '64-17-5',
      mw: '46.07',
      purity: '99.95%',
      category: 'Flammable Solvent',
      hazardClass: 'Flammable',
      signalWord: 'DANGER',
      ghsCodes: ['GHS02', 'GHS07'],
      hStatements: 'H225: Highly flammable liquid and vapor. H319: Causes serious eye irritation.',
      quantity: 46.0,
      capacity: 50,
      unit: 'L',
      zoneId: 'ZONE-A',
      zoneName: 'Flammable Bunker A-02',
      storageTemp: '15–22 °C',
      batch: 'CT-ET-9102',
      expiry: isoOffsetDays(310),
      boilingPoint: '78.4 °C',
      flashPoint: '13 °C',
      density: '0.789',
      appearance: 'Clear colorless liquid',
      unNumber: 'UN1170',
      dotClass: '3 (Flammable)',
      packingGroup: 'II',
      ventilation: 'Standard Chemical Fume Hood',
      spillKit: 'Alcohol-Resistant Polymer Pads',
      incompatibleWith: 'Strong oxidizers, potassium permanganate, chromic acid, peroxides',
      toxicityNote: 'Oral LD50 (Rat): 7,060 mg/kg. Vapor forms explosive air mixtures above 13 °C.',
      ppe: { gloves: 'Nitrile (4-mil)', eyes: 'Safety Glasses w/ Side Shields', respirator: 'Not required below 1000 ppm' },
      sdsRevision: 'Rev 4.0 (2026)',
      sdsVerified: true
    },
    {
      id: 'CHM-106',
      atomicTag: '06',
      symbol: 'NaOH',
      name: 'Sodium Hydroxide (Pellets)',
      formula: 'NaOH',
      cas: '1310-73-2',
      mw: '40.00',
      purity: '99.0%',
      category: 'Strong Base',
      hazardClass: 'Corrosive',
      signalWord: 'DANGER',
      ghsCodes: ['GHS05'],
      hStatements: 'H290: Corrosive to metals. H314: Causes severe skin burns and eye damage.',
      quantity: 19.5,
      capacity: 25,
      unit: 'kg',
      zoneId: 'ZONE-C',
      zoneName: 'Base Containment C-01',
      storageTemp: '18–25 °C',
      batch: 'CT-NH-3304',
      expiry: isoOffsetDays(420),
      boilingPoint: '1388 °C',
      flashPoint: 'Non-flammable',
      density: '2.130',
      appearance: 'White deliquescent pellets',
      unNumber: 'UN1823',
      dotClass: '8 (Corrosive)',
      packingGroup: 'II',
      ventilation: 'Dry Powder Containment Balance',
      spillKit: 'Citric Acid Base Neutralizer',
      incompatibleWith: 'Strong acids, aluminum/zinc metals (H2 gas evolution), moisture',
      toxicityNote: 'Exothermic dissolution in water; severe liquefactive necrosis on ocular/skin contact.',
      ppe: { gloves: 'Nitrile / Neoprene', eyes: 'Chemical Splash Goggles', respirator: 'P100 Dust Mask for weighing' },
      sdsRevision: 'Rev 4.5 (2026)',
      sdsVerified: true
    },
    {
      id: 'CHM-107',
      atomicTag: '07',
      symbol: 'Mn',
      name: 'Potassium Permanganate',
      formula: 'KMnO4',
      cas: '7722-64-7',
      mw: '158.03',
      purity: '99.2%',
      category: 'Oxidizer',
      hazardClass: 'Oxidizer',
      signalWord: 'DANGER',
      ghsCodes: ['GHS03', 'GHS07', 'GHS09'],
      hStatements: 'H272: May intensify fire; oxidizer. H302: Harmful if swallowed. H410: Very toxic to aquatic life.',
      quantity: 4.8,
      capacity: 15,
      unit: 'kg',
      zoneId: 'ZONE-B',
      zoneName: 'Oxidizer Vault B-01',
      storageTemp: '15–24 °C',
      batch: 'CT-KM-5518',
      expiry: isoOffsetDays(145),
      boilingPoint: 'Decomposes >240 °C',
      flashPoint: 'Non-flammable (Oxidizer)',
      density: '2.703',
      appearance: 'Dark purple crystalline granules',
      unNumber: 'UN1490',
      dotClass: '5.1 (Oxidizer)',
      packingGroup: 'II',
      ventilation: 'Exhausted Weighing Enclosure',
      spillKit: 'Inert Dry Sand / Sweeping',
      incompatibleWith: 'Glycerol, ethanol, sulfuric acid (explosive Mn2O7), combustible organics',
      toxicityNote: 'Stains tissues brown via MnO2 precipitation; severe environmental aquatic toxin.',
      ppe: { gloves: 'Nitrile', eyes: 'Splash Goggles', respirator: 'P100 Particulate' },
      sdsRevision: 'Rev 3.2 (2025)',
      sdsVerified: false
    },
    {
      id: 'CHM-108',
      atomicTag: '08',
      symbol: 'Me',
      name: 'Methanol (LC-MS Grade)',
      formula: 'CH3OH',
      cas: '67-56-1',
      mw: '32.04',
      purity: '99.98%',
      category: 'Flammable Solvent',
      hazardClass: 'Toxic',
      signalWord: 'DANGER',
      ghsCodes: ['GHS02', 'GHS06', 'GHS08'],
      hStatements: 'H225: Highly flammable. H301/H311/H331: Toxic if swallowed, dermal, or inhaled. H370: Optic nerve damage.',
      quantity: 27.6,
      capacity: 40,
      unit: 'L',
      zoneId: 'ZONE-A',
      zoneName: 'Flammable Bunker A-03',
      storageTemp: '15–22 °C',
      batch: 'CT-ME-6411',
      expiry: isoOffsetDays(175),
      boilingPoint: '64.7 °C',
      flashPoint: '11 °C',
      density: '0.792',
      appearance: 'Clear colorless liquid',
      unNumber: 'UN1230',
      dotClass: '3 (6.1 Sub-Toxic)',
      packingGroup: 'II',
      ventilation: 'Fume Hood Mandatory',
      spillKit: 'Universal Absorbent + Non-Sparking Scoop',
      incompatibleWith: 'Strong oxidizers, strong acids, alkali metals',
      toxicityNote: 'Metabolized to formic acid causing metabolic acidosis and irreversible blindness.',
      ppe: { gloves: 'Butyl Rubber (Nitrile insufficient for immersion)', eyes: 'Chemical Goggles', respirator: 'SCBA for large spills' },
      sdsRevision: 'Rev 5.0 (2026)',
      sdsVerified: true
    },
    {
      id: 'CHM-109',
      atomicTag: '09',
      symbol: 'MeCN',
      name: 'Acetonitrile (Anhydrous)',
      formula: 'CH3CN',
      cas: '75-05-8',
      mw: '41.05',
      purity: '99.9%',
      category: 'Flammable Solvent',
      hazardClass: 'Flammable',
      signalWord: 'DANGER',
      ghsCodes: ['GHS02', 'GHS07'],
      hStatements: 'H225: Highly flammable. H302+H312+H332: Harmful if swallowed, skin, inhaled. H319: Eye irritation.',
      quantity: 31.0,
      capacity: 40,
      unit: 'L',
      zoneId: 'ZONE-A',
      zoneName: 'Flammable Bunker A-05',
      storageTemp: '15–22 °C',
      batch: 'CT-AN-8203',
      expiry: isoOffsetDays(88),
      boilingPoint: '81.6 °C',
      flashPoint: '2 °C',
      density: '0.786',
      appearance: 'Clear ether-like liquid',
      unNumber: 'UN1648',
      dotClass: '3 (Flammable)',
      packingGroup: 'II',
      ventilation: 'HPLC Exhaust & Fume Hood',
      spillKit: 'Solvent Absorbent Pillows',
      incompatibleWith: 'Strong acids, strong bases, oxidizers (releases toxic HCN under heat/acid)',
      toxicityNote: 'Metabolizes slowly to cyanide in vivo; delayed toxicity symptoms up to 12 hours.',
      ppe: { gloves: 'Butyl Rubber', eyes: 'Chemical Splash Goggles', respirator: 'Organic Vapor' },
      sdsRevision: 'Rev 4.4 (2026)',
      sdsVerified: true
    },
    {
      id: 'CHM-110',
      atomicTag: '10',
      symbol: 'HCl',
      name: 'Hydrochloric Acid (37%)',
      formula: 'HCl',
      cas: '7647-01-0',
      mw: '36.46',
      purity: '37.0%',
      category: 'Strong Acid',
      hazardClass: 'Corrosive',
      signalWord: 'DANGER',
      ghsCodes: ['GHS05', 'GHS07'],
      hStatements: 'H290: Corrosive to metals. H314: Severe skin burns/eye damage. H335: Respiratory irritation.',
      quantity: 12.0,
      capacity: 25,
      unit: 'L',
      zoneId: 'ZONE-C',
      zoneName: 'Acid Cabinet C-03',
      storageTemp: '15–22 °C',
      batch: 'CT-HC-2019',
      expiry: isoOffsetDays(120),
      boilingPoint: '48.0 °C (azeotrope)',
      flashPoint: 'Non-flammable',
      density: '1.190',
      appearance: 'Pungent fuming colorless liquid',
      unNumber: 'UN1789',
      dotClass: '8 (Corrosive)',
      packingGroup: 'II',
      ventilation: 'High-Flow Acid Fume Hood',
      spillKit: 'Soda Ash Acid Neutralizer',
      incompatibleWith: 'Bases, bleach/hypochlorites (Cl2 gas!), potassium permanganate, metals',
      toxicityNote: 'HCl vapor causes immediate severe laryngospasm and pulmonary edema at high ppm.',
      ppe: { gloves: 'Neoprene / Butyl', eyes: 'Face Shield + Goggles', respirator: 'Acid Gas Cartridge' },
      sdsRevision: 'Rev 5.3 (2026)',
      sdsVerified: true
    },
    {
      id: 'CHM-111',
      atomicTag: '11',
      symbol: 'DMSO',
      name: 'Dimethyl Sulfoxide',
      formula: '(CH3)2SO',
      cas: '67-68-5',
      mw: '78.13',
      purity: '99.9%',
      category: 'Polar Aprotic',
      hazardClass: 'Low Hazard',
      signalWord: 'WARNING',
      ghsCodes: ['GHS07'],
      hStatements: 'H227: Combustible liquid. Facilitates rapid transdermal transport of dissolved solutes.',
      quantity: 16.5,
      capacity: 20,
      unit: 'L',
      zoneId: 'ZONE-D',
      zoneName: 'Ambient Dry Bay D-01',
      storageTemp: '19–24 °C',
      batch: 'CT-DM-9901',
      expiry: isoOffsetDays(365),
      boilingPoint: '189.0 °C',
      flashPoint: '87 °C',
      density: '1.100',
      appearance: 'Clear hygroscopic liquid (garlic odor)',
      unNumber: 'Not Regulated',
      dotClass: 'Non-Regulated',
      packingGroup: 'N/A',
      ventilation: 'General Lab Exhaust (6+ ACH)',
      spillKit: 'Universal Spill Pads',
      incompatibleWith: 'Acyl chlorides, strong oxidizers, strong acids, perchlorates',
      toxicityNote: 'Low intrinsic toxicity, but carries dissolved toxins rapidly across intact skin barriers.',
      ppe: { gloves: 'Thick Butyl or Silver Shield', eyes: 'Safety Goggles', respirator: 'Not normally required' },
      sdsRevision: 'Rev 3.1 (2026)',
      sdsVerified: true
    },
    {
      id: 'CHM-112',
      atomicTag: '12',
      symbol: 'NaN3',
      name: 'Sodium Azide',
      formula: 'NaN3',
      cas: '26628-22-8',
      mw: '65.01',
      purity: '99.5%',
      category: 'Azide / Toxic',
      hazardClass: 'Toxic',
      signalWord: 'DANGER',
      ghsCodes: ['GHS06', 'GHS09'],
      hStatements: 'H300/H310: Fatal if swallowed or in contact with skin. H410: Very toxic to aquatic life.',
      quantity: 1.4,
      capacity: 5,
      unit: 'kg',
      zoneId: 'ZONE-B',
      zoneName: 'Restricted Toxic Locker B-04',
      storageTemp: '15–22 °C',
      batch: 'CT-AZ-0412',
      expiry: isoOffsetDays(14),
      boilingPoint: 'Decomposes 275 °C (Explosive)',
      flashPoint: 'Explosive decomposition',
      density: '1.850',
      appearance: 'White crystalline solid',
      unNumber: 'UN1687',
      dotClass: '6.1 (Poison)',
      packingGroup: 'II',
      ventilation: 'HEPA Powder Enclosure',
      spillKit: 'Nitrous Acid / Ceric Ammonium Nitrate Neutralizer',
      incompatibleWith: 'ALL ACIDS (lethal explosive HN3 gas!), heavy metals (copper/lead pipes)',
      toxicityNote: 'Blocks cytochrome c oxidase like cyanide; forms shock-sensitive metal azides in copper drains.',
      ppe: { gloves: 'Double Nitrile', eyes: 'Full Face Shield + Goggles', respirator: 'P100 + Acid Vapor Backup' },
      sdsRevision: 'Rev 6.2 (2025)',
      sdsVerified: false
    }
  ];

  const SEED_ZONES = [
    { id: 'ZONE-A', name: 'Flammable Bunker A', targetTemp: '18.0 °C', currentTemp: 17.6, humidity: 42, status: 'OPTIMAL', maxCapacityL: 250, locked: false, ventilation: 'EX-Proof 14 ACH' },
    { id: 'ZONE-B', name: 'Cryo & Oxidizer Vault B', targetTemp: '6.0 °C', currentTemp: 5.8, humidity: 35, status: 'OPTIMAL', maxCapacityL: 120, locked: false, ventilation: 'HEPA + O2 Sensor' },
    { id: 'ZONE-C', name: 'Corrosive Acid/Base Bay C', targetTemp: '19.5 °C', currentTemp: 19.4, humidity: 46, status: 'MONITOR', maxCapacityL: 150, locked: false, ventilation: 'Wet-Scrubber Hood' },
    { id: 'ZONE-D', name: 'Ambient Dry Synthesis Bay D', targetTemp: '21.0 °C', currentTemp: 21.1, humidity: 39, status: 'OPTIMAL', maxCapacityL: 200, locked: false, ventilation: '10 ACH Laminar' }
  ];

  const SEED_INSPECTIONS = [
    { id: 'INSP-401', framework: 'OSHA HazCom 2012 (29 CFR 1910.1200)', inspector: 'Marcus Thorne', scheduledDate: isoOffsetDays(14), status: 'VERIFIED', score: 99.4, notes: '16-section SDS binder & digital QR tags 100% mapped.' },
    { id: 'INSP-402', framework: 'EU REACH Annex XVII Restriction Audit', inspector: 'Dr. Clara Lindqvist', scheduledDate: isoOffsetDays(7), status: 'DUE SOON', score: 96.8, notes: 'Verify Benzene & Sodium Azide SVHC annual volume log.' },
    { id: 'INSP-403', framework: 'EPA SARA Title III / Tier II Reporting', inspector: 'Marcus Thorne', scheduledDate: isoOffsetDays(32), status: 'VERIFIED', score: 98.9, notes: 'EHS threshold tracking active for H2SO4 and NaN3.' },
    { id: 'INSP-404', framework: 'ISO 45001 Occupational Lab Safety', inspector: 'Bureau Veritas Lab Audit', scheduledDate: isoOffsetDays(45), status: 'SCHEDULED', score: 98.2, notes: 'Fume hood face velocity & eyewash flow log certified.' }
  ];

  const SEED_MOVEMENTS = [
    { id: 'MOV-901', timestamp: isoTimestampHoursAgo(2), chemId: 'CHM-101', chemName: 'Acetone (HPLC Grade)', action: 'DISPENSE', delta: -1.5, unit: 'L', user: 'Dr. Elena Vance', role: 'researcher', purpose: 'HPLC Mobile Phase Prep (PRJ-412)' },
    { id: 'MOV-902', timestamp: isoTimestampHoursAgo(5), chemId: 'CHM-104', chemName: 'Hydrogen Peroxide (30%)', action: 'DISPENSE', delta: -0.8, unit: 'L', user: 'Dr. Elena Vance', role: 'researcher', purpose: 'Piranha Wafer Clean (Cleanroom B)' },
    { id: 'MOV-903', timestamp: isoTimestampHoursAgo(11), chemId: 'CHM-105', chemName: 'Ethanol (200 Proof)', action: 'RESTOCK', delta: 10.0, unit: 'L', user: 'Marcus Thorne', role: 'admin', purpose: 'Quarterly Fisher Scientific Delivery' },
    { id: 'MOV-904', timestamp: isoTimestampHoursAgo(18), chemId: 'CHM-102', chemName: 'Sulfuric Acid (98%)', action: 'DISPENSE', delta: -0.5, unit: 'L', user: 'Dr. Kenji Sato', role: 'researcher', purpose: 'Titration Standardization' },
    { id: 'MOV-905', timestamp: isoTimestampHoursAgo(29), chemId: 'CHM-112', chemName: 'Sodium Azide', action: 'AUDIT_CHECK', delta: 0, unit: 'kg', user: 'Marcus Thorne', role: 'admin', purpose: 'Restricted Poison Locker Weight Verification' }
  ];

  const SEED_REQUESTS = [
    { id: 'REQ-301', timestamp: isoTimestampHoursAgo(3), chemId: 'CHM-103', chemName: 'Benzene (Anhydrous)', qty: 5, unit: 'L', requester: 'Dr. Elena Vance', reason: 'Aromatic Coupling Run #19 — replacement before batch expiry', status: 'PENDING' },
    { id: 'REQ-302', timestamp: isoTimestampHoursAgo(9), chemId: 'CHM-107', chemName: 'Potassium Permanganate', qty: 5, unit: 'kg', requester: 'Dr. Kenji Sato', reason: 'Low tank alert (<35%) in Oxidizer Vault B-01', status: 'PENDING' }
  ];

  const SEED_USERS = [
    { id: 'USR-01', name: 'Dr. Elena Vance', email: 'elena.vance@chemtrack.io', pass: 'Researcher#2026', role: 'researcher', bay: 'Synthesis Bay A & D', clearance: 'Level 3 Bio-Chem' },
    { id: 'USR-02', name: 'Marcus Thorne', email: 'marcus.thorne@chemtrack.io', pass: 'AdminVault#2026', role: 'admin', bay: 'Command Center (All Zones)', clearance: 'Level 5 EHS Officer' }
  ];

  const SEED_WASTE = [
    { id: 'WST-801', stream: 'Non-Halogenated Solvent Drum #1', rcra: 'D001 / F003', volumeL: 34.5, capL: 50, zone: 'ZONE-A', status: 'MANIFESTED' },
    { id: 'WST-802', stream: 'Spent Mineral Acid Carboy', rcra: 'D002', volumeL: 16.0, capL: 25, zone: 'ZONE-C', status: 'HOLDING' }
  ];

  function createSeedState() {
    const chemicals = RAW_CHEMICALS.map(c => ({ ...c, sds: buildFullSds(c) }));
    return {
      version: 1,
      chemicals,
      zones: JSON.parse(JSON.stringify(SEED_ZONES)),
      inspections: JSON.parse(JSON.stringify(SEED_INSPECTIONS)),
      movements: JSON.parse(JSON.stringify(SEED_MOVEMENTS)),
      requests: JSON.parse(JSON.stringify(SEED_REQUESTS)),
      users: JSON.parse(JSON.stringify(SEED_USERS)),
      wasteManifest: JSON.parse(JSON.stringify(SEED_WASTE)),
      workshopBookings: [],
      recentLookups: ['CHM-101', 'CHM-102', 'CHM-103', 'CHM-104'],
      checklist: {
        fumeHood: true,
        ppeVerified: true,
        spillKit: true,
        eyewash: false
      },
      alertsSubscribed: [],
      inquiries: []
    };
  }

  function getState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) {
        const seed = createSeedState();
        localStorage.setItem(STORAGE_KEY, JSON.stringify(seed));
        return seed;
      }
      const parsed = JSON.parse(raw);
      if (!parsed || !Array.isArray(parsed.chemicals)) {
        const seed = createSeedState();
        localStorage.setItem(STORAGE_KEY, JSON.stringify(seed));
        return seed;
      }
      if (!Array.isArray(parsed.wasteManifest)) parsed.wasteManifest = JSON.parse(JSON.stringify(SEED_WASTE));
      if (!Array.isArray(parsed.workshopBookings)) parsed.workshopBookings = [];
      return parsed;
    } catch (err) {
      return createSeedState();
    }
  }

  function saveState(state) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
      global.dispatchEvent(new CustomEvent('chemtrack:state-updated', { detail: state }));
    } catch (err) {
      console.warn('ChemStore save error:', err);
    }
    return state;
  }

  function resetState() {
    const seed = createSeedState();
    return saveState(seed);
  }

  function getSession() {
    try {
      const raw = localStorage.getItem(SESSION_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch (e) {
      return null;
    }
  }

  function setSession(user) {
    if (!user) {
      localStorage.removeItem(SESSION_KEY);
    } else {
      localStorage.setItem(SESSION_KEY, JSON.stringify({
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        bay: user.bay || 'Synthesis Bay A',
        clearance: user.clearance || 'Level 2 Lab Access',
        loginAt: new Date().toISOString()
      }));
    }
    global.dispatchEvent(new CustomEvent('chemtrack:session-updated', { detail: getSession() }));
  }

  function login(email, password, expectedRole) {
    const state = getState();
    const cleanEmail = String(email || '').trim().toLowerCase();
    const user = state.users.find(u => u.email.toLowerCase() === cleanEmail);
    if (!user) {
      return { ok: false, error: 'No registered credential matches that email.' };
    }
    if (user.pass !== password) {
      return { ok: false, error: 'Invalid access token / password.' };
    }
    if (expectedRole && user.role !== expectedRole) {
      return { ok: false, error: `Account belongs to "${user.role}" role. Switch role pill above.` };
    }
    setSession(user);
    return { ok: true, user: getSession() };
  }

  function register({ name, email, password, role, bay }) {
    const state = getState();
    const cleanEmail = String(email || '').trim().toLowerCase();
    if (!name || !cleanEmail || !password) {
      return { ok: false, error: 'All registration fields are required.' };
    }
    if (state.users.some(u => u.email.toLowerCase() === cleanEmail)) {
      return { ok: false, error: 'Email already enrolled in ChemTrack directory.' };
    }
    const newUser = {
      id: 'USR-' + String(state.users.length + 11),
      name: name.trim(),
      email: cleanEmail,
      pass: password,
      role: role === 'admin' ? 'admin' : 'researcher',
      bay: bay || (role === 'admin' ? 'Command Center (All Zones)' : 'Synthesis Bay A & D'),
      clearance: role === 'admin' ? 'Level 5 EHS Officer' : 'Level 3 Bio-Chem'
    };
    state.users.push(newUser);
    saveState(state);
    setSession(newUser);
    return { ok: true, user: getSession() };
  }

  function logout() {
    setSession(null);
  }

  function daysUntilExpiry(expiryStr) {
    const target = new Date(expiryStr + 'T00:00:00');
    const now = new Date();
    return Math.ceil((target - now) / 86400000);
  }

  function getExpiryStatus(chem) {
    const days = daysUntilExpiry(chem.expiry);
    if (days <= 0) return { code: 'EXPIRED', label: 'Expired', badge: 'badge-hazard', days };
    if (days <= 30) return { code: 'CRITICAL', label: `Expires in ${days}d`, badge: 'badge-hazard', days };
    if (days <= 90) return { code: 'WARNING', label: `${days}d left`, badge: 'badge-warn', days };
    return { code: 'HEALTHY', label: `${days}d valid`, badge: 'badge-safe', days };
  }

  function getChemicalById(id) {
    return getState().chemicals.find(c => c.id === id) || null;
  }

  function recordLookup(chemId) {
    const state = getState();
    state.recentLookups = [chemId, ...state.recentLookups.filter(id => id !== chemId)].slice(0, 6);
    saveState(state);
  }

  function addChemical(payload) {
    const state = getState();
    const nextNum = state.chemicals.length + 1;
    const id = 'CHM-' + String(100 + nextNum + Math.floor(Math.random() * 90));
    const zoneMatch = state.zones.find(z => z.id === payload.zoneId) || state.zones[0];
    const chemObj = {
      id,
      atomicTag: String(nextNum).padStart(2, '0'),
      symbol: (payload.symbol || payload.formula || 'X').slice(0, 4),
      name: payload.name,
      formula: payload.formula || 'N/A',
      cas: payload.cas,
      mw: payload.mw || '100.0',
      purity: payload.purity || '99.0%',
      category: payload.category || 'Flammable Solvent',
      hazardClass: payload.hazardClass || 'Flammable',
      signalWord: payload.hazardClass === 'Low Hazard' ? 'WARNING' : 'DANGER',
      ghsCodes: payload.hazardClass === 'Corrosive' ? ['GHS05'] :
                payload.hazardClass === 'Oxidizer' ? ['GHS03', 'GHS07'] :
                payload.hazardClass === 'Toxic' ? ['GHS06', 'GHS08'] :
                payload.hazardClass === 'Low Hazard' ? ['GHS07'] : ['GHS02', 'GHS07'],
      hStatements: payload.hStatements || `Classified under ${payload.hazardClass || 'Flammable'} protocol. Follow PPE & storage guidelines.`,
      quantity: Number(payload.quantity) || 10,
      capacity: Math.max(Number(payload.capacity) || 25, Number(payload.quantity) || 10),
      unit: payload.unit || 'L',
      zoneId: zoneMatch.id,
      zoneName: payload.zoneName || zoneMatch.name,
      storageTemp: payload.storageTemp || zoneMatch.targetTemp,
      batch: payload.batch || ('CT-' + Math.floor(1000 + Math.random() * 8999)),
      expiry: payload.expiry || isoOffsetDays(180),
      boilingPoint: payload.boilingPoint || '78 °C',
      flashPoint: payload.flashPoint || '12 °C',
      density: payload.density || '0.95',
      appearance: payload.appearance || 'Laboratory grade chemical reagent',
      unNumber: payload.unNumber || 'UN1993',
      dotClass: payload.hazardClass || '3',
      packingGroup: 'II',
      ventilation: 'Certified Chemical Fume Hood',
      spillKit: 'Universal Chemical Spill Kit',
      incompatibleWith: payload.incompatibleWith || 'Incompatible hazard classes per segregation matrix',
      toxicityNote: 'Refer to Section 8 PPE & exposure controls before dispensing.',
      ppe: { gloves: 'Nitrile / Butyl', eyes: 'Chemical Splash Goggles', respirator: 'Organic/Acid Rated' },
      sdsRevision: 'Rev 1.0 (2026)',
      sdsVerified: true
    };
    chemObj.sds = buildFullSds(chemObj);
    state.chemicals.unshift(chemObj);
    const sess = getSession();
    state.movements.unshift({
      id: 'MOV-' + Date.now().toString().slice(-4),
      timestamp: new Date().toISOString(),
      chemId: chemObj.id,
      chemName: chemObj.name,
      action: 'ADD_SKU',
      delta: chemObj.quantity,
      unit: chemObj.unit,
      user: sess ? sess.name : 'Marcus Thorne',
      role: 'admin',
      purpose: `New chemical SKU registered (${chemObj.batch})`
    });
    saveState(state);
    return chemObj;
  }

  function updateChemical(id, patch) {
    const state = getState();
    const idx = state.chemicals.findIndex(c => c.id === id);
    if (idx === -1) return null;
    const prev = state.chemicals[idx];
    const updated = {
      ...prev,
      ...patch,
      quantity: patch.quantity !== undefined ? Math.max(0, Number(patch.quantity)) : prev.quantity,
      capacity: patch.capacity !== undefined ? Math.max(1, Number(patch.capacity)) : prev.capacity
    };
    if (updated.quantity > updated.capacity) updated.capacity = updated.quantity;
    updated.sds = buildFullSds(updated);
    state.chemicals[idx] = updated;

    const delta = Number((updated.quantity - prev.quantity).toFixed(2));
    const sess = getSession();
    state.movements.unshift({
      id: 'MOV-' + Date.now().toString().slice(-4),
      timestamp: new Date().toISOString(),
      chemId: updated.id,
      chemName: updated.name,
      action: delta !== 0 ? (delta > 0 ? 'RESTOCK' : 'ADJUST') : 'UPDATE_META',
      delta,
      unit: updated.unit,
      user: sess ? sess.name : 'Marcus Thorne',
      role: sess ? sess.role : 'admin',
      purpose: patch.reason || 'Admin batch / quantity update'
    });
    saveState(state);
    return updated;
  }

  function deleteChemical(id) {
    const state = getState();
    const target = state.chemicals.find(c => c.id === id);
    if (!target) return false;
    state.chemicals = state.chemicals.filter(c => c.id !== id);
    const sess = getSession();
    state.movements.unshift({
      id: 'MOV-' + Date.now().toString().slice(-4),
      timestamp: new Date().toISOString(),
      chemId: target.id,
      chemName: target.name,
      action: 'REMOVE_SKU',
      delta: -target.quantity,
      unit: target.unit,
      user: sess ? sess.name : 'Marcus Thorne',
      role: 'admin',
      purpose: 'Decommissioned / Hazardous Waste Manifested'
    });
    saveState(state);
    return true;
  }

  function dispenseChemical({ chemId, amount, purpose, userName }) {
    const state = getState();
    const idx = state.chemicals.findIndex(c => c.id === chemId);
    if (idx === -1) return { ok: false, error: 'Chemical not found in inventory.' };
    const chem = state.chemicals[idx];
    const qty = Number(amount);
    if (!qty || qty <= 0) return { ok: false, error: 'Enter a valid dispense amount greater than 0.' };
    if (qty > chem.quantity) return { ok: false, error: `Insufficient stock: only ${chem.quantity} ${chem.unit} available.` };

    chem.quantity = Number((chem.quantity - qty).toFixed(2));
    state.chemicals[idx] = chem;
    const sess = getSession();
    state.movements.unshift({
      id: 'MOV-' + Date.now().toString().slice(-4),
      timestamp: new Date().toISOString(),
      chemId: chem.id,
      chemName: chem.name,
      action: 'DISPENSE',
      delta: -qty,
      unit: chem.unit,
      user: userName || (sess ? sess.name : 'Dr. Elena Vance'),
      role: sess ? sess.role : 'researcher',
      purpose: purpose || 'Standard Lab Protocol'
    });
    saveState(state);
    return { ok: true, chemical: chem };
  }

  function requestStock({ chemId, qty, reason, requester }) {
    const state = getState();
    const chem = state.chemicals.find(c => c.id === chemId);
    if (!chem) return { ok: false, error: 'Compound not found.' };
    const req = {
      id: 'REQ-' + Date.now().toString().slice(-4),
      timestamp: new Date().toISOString(),
      chemId: chem.id,
      chemName: chem.name,
      qty: Number(qty) || 5,
      unit: chem.unit,
      requester: requester || 'Dr. Elena Vance',
      reason: reason || 'Low inventory replenishment request',
      status: 'PENDING'
    };
    state.requests.unshift(req);
    saveState(state);
    return { ok: true, request: req };
  }

  function resolveRequest(reqId, decision) {
    const state = getState();
    const req = state.requests.find(r => r.id === reqId);
    if (!req || req.status !== 'PENDING') return false;
    req.status = decision; // 'APPROVED' | 'REJECTED'
    if (decision === 'APPROVED') {
      const chem = state.chemicals.find(c => c.id === req.chemId);
      if (chem) {
        chem.quantity = Number((chem.quantity + req.qty).toFixed(2));
        if (chem.quantity > chem.capacity) chem.capacity = chem.quantity;
        state.movements.unshift({
          id: 'MOV-' + Date.now().toString().slice(-4),
          timestamp: new Date().toISOString(),
          chemId: chem.id,
          chemName: chem.name,
          action: 'RESTOCK',
          delta: req.qty,
          unit: chem.unit,
          user: 'Marcus Thorne (Approved)',
          role: 'admin',
          purpose: `Approved request ${req.id} for ${req.requester}`
        });
      }
    }
    saveState(state);
    return true;
  }

  function toggleZoneLock(zoneId) {
    const state = getState();
    const zone = state.zones.find(z => z.id === zoneId);
    if (!zone) return null;
    zone.locked = !zone.locked;
    zone.status = zone.locked ? 'QUARANTINE' : 'OPTIMAL';
    saveState(state);
    return zone;
  }

  function verifySds(chemId) {
    const state = getState();
    const chem = state.chemicals.find(c => c.id === chemId);
    if (!chem) return null;
    chem.sdsVerified = true;
    chem.sdsRevision = 'Rev 6.4 (Verified 2026)';
    chem.sds = buildFullSds(chem);
    saveState(state);
    return chem;
  }

  function completeInspection(inspId) {
    const state = getState();
    const insp = state.inspections.find(i => i.id === inspId);
    if (!insp) return null;
    insp.status = 'VERIFIED';
    insp.score = Math.min(100, Number((insp.score + 0.6).toFixed(1)));
    saveState(state);
    return insp;
  }

  // Deterministic Co-Storage Compatibility Matrix
  function checkCompatibility(idA, idB) {
    const a = getChemicalById(idA);
    const b = getChemicalById(idB);
    if (!a || !b) return null;
    if (a.id === b.id) {
      return {
        status: 'COMPATIBLE',
        badge: 'badge-safe',
        title: 'Identical Compound',
        detail: `${a.name} can be consolidated in the same approved primary containment bay (${a.zoneId}).`,
        rule: 'Same CAS & Hazard Class'
      };
    }

    const cats = [a.category, b.category].sort().join(' + ');
    const pairNames = [a.name, b.name].join(' ').toLowerCase();

    // Special critical pairs
    if (pairNames.includes('acetone') && pairNames.includes('hydrogen peroxide')) {
      return {
        status: 'INCOMPATIBLE',
        badge: 'badge-hazard',
        title: 'CRITICAL: Explosive Peroxide Formation',
        detail: 'Acetone + Hydrogen Peroxide forms shock-sensitive triacetone triperoxide (TATP) under trace acid catalysis. Strict vault separation mandatory.',
        rule: 'NFPA/EPA Group 104 Explosive Risk'
      };
    }
    if (pairNames.includes('sodium azide') && (cats.includes('Strong Acid'))) {
      return {
        status: 'INCOMPATIBLE',
        badge: 'badge-hazard',
        title: 'LETHAL HAZARD: Hydrazoic Acid Evolution',
        detail: 'Sodium Azide reacts rapidly with acids to generate volatile, explosive, and fatal Hydrazoic Acid (HN3) gas. Store in locked Zone B away from all acids.',
        rule: 'Segregation Group: Azides vs Acids'
      };
    }

    const matrix = {
      'Flammable Solvent + Oxidizer': {
        status: 'INCOMPATIBLE', badge: 'badge-hazard',
        title: 'INCOMPATIBLE: Fire & Explosion Ignition Risk',
        detail: 'Oxidizers vigorously accelerate combustion of organic flammable vapors. Separate by fire-rated wall or minimum 6m physical distance.',
        rule: 'OSHA 1910.106 / GHS02 vs GHS03'
      },
      'Oxidizer + Strong Acid': {
        status: 'INCOMPATIBLE', badge: 'badge-hazard',
        title: 'INCOMPATIBLE: Violent Decomposition / Toxic Gas',
        detail: 'Strong acids catalyze explosive oxidizer decomposition (e.g., Mn2O7 or O2 overpressure). Never co-store in same secondary spill tray.',
        rule: 'Segregation: Class 5.1 vs Class 8'
      },
      'Strong Acid + Strong Base': {
        status: 'INCOMPATIBLE', badge: 'badge-hazard',
        title: 'INCOMPATIBLE: Violent Exothermic Neutralization',
        detail: 'Co-spillage produces violent boiling, corrosive aerosol splatter, and structural containment breach. Use separate Acid & Base cabinets.',
        rule: 'pH Segregation Protocol'
      },
      'Azide / Toxic + Oxidizer': {
        status: 'CAUTION', badge: 'badge-warn',
        title: 'CAUTION: Separate Secondary Containment',
        detail: 'Requires dedicated spill trays and locked poison tiering inside Vault B.',
        rule: 'Toxic / Oxidizer Sub-Tiering'
      },
      'Flammable Solvent + Strong Acid': {
        status: 'INCOMPATIBLE', badge: 'badge-hazard',
        title: 'INCOMPATIBLE: Exothermic Esterification / Fire',
        detail: 'Concentrated mineral acids heat and ignite volatile flammable solvents. Keep Flammable Bunker A strictly isolated from Acid Cabinet C.',
        rule: 'Class 3 vs Class 8 Isolation'
      },
      'Flammable Solvent + Flammable Solvent': {
        status: 'COMPATIBLE', badge: 'badge-safe',
        title: 'COMPATIBLE: Flammable Bunker Co-Storage',
        detail: 'Both compounds belong to Flammable Organic Solvents (Class 3). Safe for co-storage in grounded, explosion-proof Zone A.',
        rule: 'Shared Class 3 Grounded Cabinet'
      },
      'Strong Acid + Strong Acid': {
        status: 'COMPATIBLE', badge: 'badge-safe',
        title: 'COMPATIBLE: Acid Cabinet Co-Storage',
        detail: 'Both mineral acids may share lined corrosive containment trays in Zone C (segregated from organics & bases).',
        rule: 'Corrosive Acid Sub-Bay'
      },
      'Oxidizer + Oxidizer': {
        status: 'CAUTION', badge: 'badge-warn',
        title: 'CAUTION: Verify Purity & Vent Caps',
        detail: 'Both are Class 5.1 Oxidizers. May occupy Zone B shelves if kept in original vented HDPE/glass containers free of metal dust.',
        rule: 'Zone B Oxidizer Shelf Rules'
      }
    };

    if (matrix[cats]) return matrix[cats];

    if (a.hazardClass === 'Low Hazard' || b.hazardClass === 'Low Hazard') {
      return {
        status: 'CAUTION',
        badge: 'badge-warn',
        title: 'CAUTION: Secondary Tray Segregation',
        detail: `${a.name} and ${b.name} are not directly explosive together, though DMSO should remain in Ambient Bay D away from strong acids/oxidizers.`,
        rule: 'Zone Segregation Best Practice'
      };
    }

    return {
      status: 'INCOMPATIBLE',
      badge: 'badge-hazard',
      title: 'SEGREGATION REQUIRED: Incompatible Hazard Tiers',
      detail: `${a.hazardClass} (${a.zoneId}) and ${b.hazardClass} (${b.zoneId}) require separate physical storage cabinets to prevent cross-reaction during spill events.`,
      rule: 'ChemTrack Deterministic Matrix'
    };
  }

  function computeMetrics() {
    const state = getState();
    const totalSkus = state.chemicals.length;
    const criticalExpiries = state.chemicals.filter(c => getExpiryStatus(c).days <= 30).length;
    const lowStock = state.chemicals.filter(c => (c.quantity / c.capacity) < 0.35).length;
    const sdsVerifiedCount = state.chemicals.filter(c => c.sdsVerified).length;
    const sdsPct = totalSkus ? (sdsVerifiedCount / totalSkus) * 100 : 100;
    const inspAvg = state.inspections.length
      ? state.inspections.reduce((acc, i) => acc + i.score, 0) / state.inspections.length
      : 99;
    const penalty = criticalExpiries * 1.1;
    const complianceScore = Math.max(82, Math.min(99.9, Number(((sdsPct * 0.35 + inspAvg * 0.65) - penalty * 0.25).toFixed(1))));

    const byHazard = {};
    state.chemicals.forEach(c => {
      byHazard[c.hazardClass] = (byHazard[c.hazardClass] || 0) + 1;
    });

    const todayStr = new Date().toISOString().slice(0, 10);
    const dailyMovements = state.movements.filter(m => m.timestamp.slice(0, 10) === todayStr).length || state.movements.length;

    return {
      totalSkus,
      criticalExpiries,
      lowStock,
      sdsVerifiedCount,
      complianceScore,
      byHazard,
      dailyMovements,
      pendingRequests: state.requests.filter(r => r.status === 'PENDING').length
    };
  }

  function exportInventoryCSV() {
    const state = getState();
    const headers = ['ID', 'Name', 'Formula', 'CAS', 'HazardClass', 'Quantity', 'Unit', 'Capacity', 'Zone', 'Batch', 'Expiry', 'SDSVerified'];
    const rows = state.chemicals.map(c => [
      c.id, `"${c.name}"`, c.formula, c.cas, c.hazardClass, c.quantity, c.unit, c.capacity, c.zoneId, c.batch, c.expiry, c.sdsVerified
    ].join(','));
    return [headers.join(','), ...rows].join('\n');
  }

  function downloadFile(filename, content, mime) {
    const blob = new Blob([content], { type: mime || 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    setTimeout(() => {
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    }, 100);
  }

  // Initialize theme & atmosphere palette immediately on script parse when in browser DOM
  const PALETTE_KEY = 'chemtrack_lab_palette';
  const hasBrowserDOM = typeof document !== 'undefined';
  const savedTheme = (hasBrowserDOM && typeof localStorage !== 'undefined' ? localStorage.getItem(THEME_KEY) : null) || 'dark';
  const savedPalette = (hasBrowserDOM && typeof localStorage !== 'undefined' ? localStorage.getItem(PALETTE_KEY) : null) || 'cobalt';
  if (hasBrowserDOM && document.documentElement) {
    document.documentElement.setAttribute('data-theme', savedTheme);
    document.documentElement.setAttribute('data-palette', savedPalette);
  }

  function logWasteStream({ stream, rcra, volumeL, zone }) {
    const state = getState();
    const entry = {
      id: 'WST-' + Date.now().toString().slice(-3),
      stream: stream || 'Spent Lab Solvent Mix',
      rcra: rcra || 'D001',
      volumeL: Number(volumeL) || 2.5,
      capL: Math.max(25, Number(volumeL) || 2.5),
      zone: zone || 'ZONE-A',
      status: 'MANIFESTED'
    };
    state.wasteManifest.unshift(entry);
    saveState(state);
    return entry;
  }

  function bookWorkshop({ topic, teamSize, date, email }) {
    const state = getState();
    const booking = {
      id: 'WKS-' + Math.floor(1000 + Math.random() * 8999),
      topic,
      teamSize: Number(teamSize) || 8,
      date,
      email,
      createdAt: new Date().toISOString()
    };
    state.workshopBookings.unshift(booking);
    saveState(state);
    return booking;
  }

  global.ChemStore = {
    STORAGE_KEY,
    SESSION_KEY,
    THEME_KEY,
    PALETTE_KEY,
    getState,
    saveState,
    resetState,
    getSession,
    setSession,
    login,
    register,
    logout,
    daysUntilExpiry,
    getExpiryStatus,
    getChemicalById,
    recordLookup,
    addChemical,
    updateChemical,
    deleteChemical,
    dispenseChemical,
    requestStock,
    resolveRequest,
    toggleZoneLock,
    verifySds,
    completeInspection,
    logWasteStream,
    bookWorkshop,
    checkCompatibility,
    computeMetrics,
    exportInventoryCSV,
    downloadFile
  };
})(typeof window !== 'undefined' ? window : globalThis);
