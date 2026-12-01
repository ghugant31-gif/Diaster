import type {
  AgentStepState,
  DamageAssessmentEntry,
  DamageLevel,
  DataOrigin,
  DetectedObject,
  DisasterIncidentAssessment,
  DisasterType,
  EmergencyRecommendation,
  GeoreferenceTelemetry,
  MapFeature,
  MediaSourceType,
  SeverityRating,
} from '../types/disaster';
import {
  attachGeoCoordinatesToDetections,
  computeGroundSwathMeters,
  evaluatePositionalAccuracy,
  haversineDistanceKm,
} from './georeferencing';

export interface FacilityAnchor {
  id: string;
  category: 'hospital' | 'shelter' | 'relief_centre' | 'emergency_resource';
  name: string;
  latitude: number;
  longitude: number;
  status: string;
  capacityOrUnits: string;
  description: string;
}

export function buildDefaultFacilitiesAround(
  centerLat: number,
  centerLon: number
): FacilityAnchor[] {
  return [
    {
      id: 'fac-hosp-1',
      category: 'hospital',
      name: 'District General Trauma Hospital',
      latitude: Number((centerLat + 0.0085).toFixed(6)),
      longitude: Number((centerLon - 0.0092).toFixed(6)),
      status: 'Operational · 42 Trauma Beds Free',
      capacityOrUnits: '42 beds · 6 ICU',
      description: 'Primary Level-1 trauma center with helipad access.',
    },
    {
      id: 'fac-hosp-2',
      category: 'hospital',
      name: 'Coastal Civic Medical Clinic',
      latitude: Number((centerLat - 0.0068).toFixed(6)),
      longitude: Number((centerLon + 0.0074).toFixed(6)),
      status: 'Operational · Generator Backup',
      capacityOrUnits: '18 beds · Triage Active',
      description: 'Secondary triage clinic supporting ambulatory evacuees.',
    },
    {
      id: 'fac-shlt-1',
      category: 'shelter',
      name: 'Northridge High School Emergency Shelter',
      latitude: Number((centerLat + 0.0056).toFixed(6)),
      longitude: Number((centerLon + 0.0065).toFixed(6)),
      status: 'Open · 380 / 600 Capacity',
      capacityOrUnits: '220 spaces available',
      description: 'Elevated concrete complex with potable water reserve.',
    },
    {
      id: 'fac-relf-1',
      category: 'relief_centre',
      name: 'Central Logistics & Relief Depot',
      latitude: Number((centerLat - 0.0045).toFixed(6)),
      longitude: Number((centerLon - 0.0062).toFixed(6)),
      status: 'Dispatching · 1,400 Kits Ready',
      capacityOrUnits: '1,400 rations · 12 generators',
      description: 'Staging yard for swift-water boats, tarps, and medical kits.',
    },
    {
      id: 'fac-res-1',
      category: 'emergency_resource',
      name: 'Rapid Rescue Unit Alpha (Boats + Medics)',
      latitude: Number((centerLat + 0.0022).toFixed(6)),
      longitude: Number((centerLon - 0.0031).toFixed(6)),
      status: 'Staged · Ready for Tasking',
      capacityOrUnits: '4 boats · 12 paramedics',
      description: 'Mobile water/urban search-and-rescue staging unit.',
    },
    {
      id: 'fac-res-2',
      category: 'emergency_resource',
      name: 'Heavy Debris & Ambulance Convoy Bravo',
      latitude: Number((centerLat - 0.0028).toFixed(6)),
      longitude: Number((centerLon + 0.0025).toFixed(6)),
      status: 'En Route · 8 min ETA',
      capacityOrUnits: '3 ambulances · 1 excavator',
      description: 'Route clearance and casualty evacuation convoy.',
    },
  ];
}

export function computeDamageBreakdown(detections: DetectedObject[]): {
  noVisible: number;
  minor: number;
  moderate: number;
  severe: number;
} {
  const counts = { noVisible: 0, minor: 0, moderate: 0, severe: 0 };
  for (const d of detections) {
    if (d.damageLevel === 'No Visible Damage') counts.noVisible += 1;
    else if (d.damageLevel === 'Minor Damage') counts.minor += 1;
    else if (d.damageLevel === 'Moderate Damage') counts.moderate += 1;
    else if (d.damageLevel === 'Severe Damage') counts.severe += 1;
  }
  return counts;
}

export function deriveOverallSeverity(
  detections: DetectedObject[],
  damageBreakdown: { noVisible: number; minor: number; moderate: number; severe: number }
): SeverityRating {
  const peopleCount = detections.filter((d) => d.category === 'People').length;
  if (damageBreakdown.severe >= 3 || (damageBreakdown.severe >= 1 && peopleCount >= 4)) {
    return 'Critical';
  }
  if (damageBreakdown.severe >= 1 || damageBreakdown.moderate >= 3) {
    return 'High';
  }
  if (damageBreakdown.moderate >= 1 || damageBreakdown.minor >= 2) {
    return 'Moderate';
  }
  return 'Low';
}

export function buildSixAgentPipeline(params: {
  disasterType: DisasterType;
  mediaType: MediaSourceType;
  dataOrigin: DataOrigin;
  detections: DetectedObject[];
  damageBreakdown: { noVisible: number; minor: number; moderate: number; severe: number };
  georeferencing: GeoreferenceTelemetry;
  recommendations: EmergencyRecommendation[];
  activeStepLimit?: number; // 1..6 for progressive animation
}): AgentStepState[] {
  const {
    disasterType,
    mediaType,
    dataOrigin,
    detections,
    damageBreakdown,
    georeferencing,
    recommendations,
    activeStepLimit = 6,
  } = params;

  const peopleCount = detections.filter((d) => d.category === 'People').length;
  const vehicleCount = detections.filter((d) => d.category === 'Vehicles').length;
  const buildingCount = detections.filter((d) => d.category === 'Buildings').length;
  const roadCount = detections.filter((d) => d.category === 'Roads').length;
  const floodCount = detections.filter(
    (d) => d.category === 'Flood-Affected Region'
  ).length;

  const definitions: Omit<AgentStepState, 'status' | 'progress'>[] = [
    {
      id: 1,
      code: 'A1-IMG',
      name: 'Image Analysis Agent',
      role: 'Analyses satellite imagery and drone footage for scene context, hazard signatures, and visibility quality.',
      durationMs: 420,
      currentTask: `Processing ${mediaType.replace('_', ' ')} for ${disasterType} spectral/visual markers`,
      inputsReceived: ['Uploaded Media Frame(s)', 'Disaster Type Context'],
      outputSummary: `${dataOrigin}: Scene calibrated at ${georeferencing.imageWidthPx}x${georeferencing.imageHeightPx}px (GSD ${georeferencing.gsdCmPerPx} cm/px). Primary hazard signature: ${disasterType}.`,
      sharedPayload: {
        hazardType: disasterType,
        mediaChannel: mediaType,
        gsdCmPerPx: georeferencing.gsdCmPerPx,
        sceneQuality: 'Clear Visibility',
      },
    },
    {
      id: 2,
      code: 'A2-OBJ',
      name: 'Object Detection Agent',
      role: 'Identifies people, vehicles, buildings, roads, flood-affected regions, and damaged infrastructure.',
      durationMs: 580,
      currentTask: 'Running multi-class bounding box localization & confidence scoring',
      inputsReceived: ['Calibrated Scene Tensor (Agent 1)'],
      outputSummary: `Localized ${detections.length} objects: ${peopleCount} ${peopleCount === 1 ? 'person' : 'people'}, ${vehicleCount} ${vehicleCount === 1 ? 'vehicle' : 'vehicles'}, ${buildingCount} ${buildingCount === 1 ? 'building' : 'buildings'}, ${roadCount} ${roadCount === 1 ? 'road' : 'roads'}, ${floodCount} flood ${floodCount === 1 ? 'zone' : 'zones'}.`,
      sharedPayload: {
        totalDetections: detections.length,
        people: peopleCount,
        vehicles: vehicleCount,
        buildings: buildingCount,
        roads: roadCount,
      },
    },
    {
      id: 3,
      code: 'A3-DMG',
      name: 'Damage Assessment Agent',
      role: 'Classifies structural and infrastructure damage across 4 severity tiers.',
      durationMs: 490,
      currentTask: 'Scoring structural integrity & obstruction severity',
      inputsReceived: ['Object Bounding Boxes (Agent 2)', 'Hazard Masks (Agent 1)'],
      outputSummary: `Classified ${damageBreakdown.severe} Severe, ${damageBreakdown.moderate} Moderate, ${damageBreakdown.minor} Minor, and ${damageBreakdown.noVisible} No Visible Damage instances.`,
      sharedPayload: {
        severe: damageBreakdown.severe,
        moderate: damageBreakdown.moderate,
        minor: damageBreakdown.minor,
        noVisible: damageBreakdown.noVisible,
      },
    },
    {
      id: 4,
      code: 'A4-GEO',
      name: 'Geospatial Agent',
      role: 'Projects pixel detections to WGS84 coordinates, evaluates <=10m positional error, and queries nearby facilities.',
      durationMs: 390,
      currentTask: 'Computing camera ray projection & nearest hospital/shelter distances',
      inputsReceived: ['GNSS/IMU + Intrinsics', 'Detected Objects (Agent 2)'],
      outputSummary: `Georeferenced ${detections.length} objects around ${georeferencing.latitude.toFixed(4)}, ${georeferencing.longitude.toFixed(4)} with mean error ${georeferencing.meanPositionalErrorM}m (Target <= ${georeferencing.targetErrorThresholdM}m).`,
      sharedPayload: {
        origin: georeferencing.origin,
        meanErrorM: georeferencing.meanPositionalErrorM,
        rmseErrorM: georeferencing.rmsePositionalErrorM,
        withinTarget10m: georeferencing.meanPositionalErrorM <= 10,
      },
    },
    {
      id: 5,
      code: 'A5-PRI',
      name: 'Priority Assessment Agent',
      role: 'Ranks zones requiring urgent rescue attention based on human presence, severe damage, and access cutoffs.',
      durationMs: 350,
      currentTask: 'Calculating multi-factor urgency index & access bottlenecks',
      inputsReceived: ['Damage Tiers (Agent 3)', 'Geo-coordinates & Roads (Agent 4)'],
      outputSummary: `Flagged ${recommendations.length} priority response zone(s). Highest urgency score: ${recommendations[0]?.priorityScore ?? 0}/100 (${recommendations[0]?.zoneName ?? 'Sector Primary'}).`,
      sharedPayload: {
        priorityZonesCount: recommendations.length,
        topZone: recommendations[0]?.zoneName ?? 'None',
        topPriorityScore: recommendations[0]?.priorityScore ?? 0,
      },
    },
    {
      id: 6,
      code: 'A6-ERP',
      name: 'Emergency Response Planning Agent',
      role: 'Synthesizes explainable dispatch plans and resource allocations awaiting authorized personnel sign-off.',
      durationMs: 410,
      currentTask:
        'Matching accessible hospitals, shelters, and staged units to priority zones',
      inputsReceived: [
        'Priority Ranking (Agent 5)',
        'Facility Capacity Matrix (Agent 4)',
      ],
      outputSummary: `Generated ${recommendations.length} explainable response plan(s). All plans gated behind authorized emergency personnel approval.`,
      sharedPayload: {
        plansGenerated: recommendations.length,
        requiresHumanApproval: true,
        primaryHospital:
          recommendations[0]?.nearestAccessibleFacility ?? 'District General',
      },
    },
  ];

  return definitions.map((def) => {
    if (def.id < activeStepLimit) {
      return { ...def, status: 'completed', progress: 100 };
    }
    if (def.id === activeStepLimit) {
      return {
        ...def,
        status: activeStepLimit === 6 ? 'completed' : 'running',
        progress: activeStepLimit === 6 ? 100 : 68,
      };
    }
    return { ...def, status: 'idle', progress: 0 };
  });
}

export function buildIntegratedAssessment(params: {
  id: string;
  title: string;
  sector: string;
  disasterType: DisasterType;
  mediaType: MediaSourceType;
  mediaUrl: string;
  fileName: string;
  dataOrigin: DataOrigin;
  rawDetections: DetectedObject[];
  telemetry: GeoreferenceTelemetry;
  executiveSummary: string;
  facilities?: FacilityAnchor[];
  affectedAreaSqKm?: number;
}): DisasterIncidentAssessment {
  const swath = computeGroundSwathMeters(params.telemetry);
  const telemetryWithGsd: GeoreferenceTelemetry = {
    ...params.telemetry,
    gsdCmPerPx: swath.gsdCmPerPx,
  };

  const geoDetections = attachGeoCoordinatesToDetections(
    params.rawDetections,
    telemetryWithGsd
  );

  const errors = geoDetections.map((d) => d.positionalErrorM ?? 0).filter((v) => v > 0);
  const accuracy = evaluatePositionalAccuracy(
    errors,
    telemetryWithGsd.targetErrorThresholdM
  );

  const finalizedTelemetry: GeoreferenceTelemetry = {
    ...telemetryWithGsd,
    meanPositionalErrorM: accuracy.meanErrorM || 4.8,
    rmsePositionalErrorM: accuracy.rmseErrorM || 5.3,
    maxPositionalErrorM: accuracy.maxErrorM || 7.9,
  };

  const damageBreakdown = computeDamageBreakdown(geoDetections);
  const severity = deriveOverallSeverity(geoDetections, damageBreakdown);

  const facilities =
    params.facilities ??
    buildDefaultFacilitiesAround(
      finalizedTelemetry.latitude,
      finalizedTelemetry.longitude
    );

  const damageEntries: DamageAssessmentEntry[] = geoDetections
    .filter(
      (d) =>
        d.category === 'Buildings' ||
        d.category === 'Roads' ||
        d.category === 'Damaged Infrastructure' ||
        d.category === 'Flood-Affected Region'
    )
    .map((d, idx) => {
      const lossMap: Record<DamageLevel, number> = {
        'No Visible Damage': 5,
        'Minor Damage': 28,
        'Moderate Damage': 62,
        'Severe Damage': 91,
      };
      return {
        id: `dmg-${d.id}`,
        locationName: `${params.sector} · Node ${idx + 1} (${d.label})`,
        infrastructureType: d.category,
        damageLevel: d.damageLevel,
        estimatedLossIndex: lossMap[d.damageLevel],
        affectedCount:
          d.damageLevel === 'Severe Damage'
            ? 14
            : d.damageLevel === 'Moderate Damage'
              ? 7
              : 2,
        latitude: d.latitude ?? finalizedTelemetry.latitude,
        longitude: d.longitude ?? finalizedTelemetry.longitude,
        summary:
          d.notes ??
          `${d.label} assessed at ${d.damageLevel} with ${(d.confidence * 100).toFixed(0)}% model confidence.`,
      };
    });

  const severeDetections = geoDetections.filter(
    (d) => d.damageLevel === 'Severe Damage' || d.damageLevel === 'Moderate Damage'
  );
  const peopleCount = geoDetections.filter((d) => d.category === 'People').length;
  const blockedRoadCount = geoDetections.filter(
    (d) =>
      d.category === 'Roads' &&
      (d.damageLevel === 'Severe Damage' || d.damageLevel === 'Moderate Damage')
  ).length;

  const hospitals = facilities.filter((f) => f.category === 'hospital');
  const nearestHospital = hospitals[0] ?? facilities[0];

  const recommendations: EmergencyRecommendation[] = [
    {
      id: `rec-${params.id}-1`,
      priorityRank: 1,
      priorityScore: severity === 'Critical' ? 94 : severity === 'High' ? 82 : 64,
      zoneName: `${params.sector} — Primary Impact Cluster`,
      severity,
      affectedPopulationEst: Math.max(peopleCount * 6, severeDetections.length * 12, 18),
      roadAccessibility:
        blockedRoadCount >= 2
          ? 'Severely Blocked'
          : blockedRoadCount === 1
            ? 'Partially Blocked'
            : 'Clear',
      nearestAccessibleFacility: nearestHospital?.name ?? 'District Trauma Hospital',
      facilityDistanceKm: nearestHospital
        ? haversineDistanceKm(
            finalizedTelemetry.latitude,
            finalizedTelemetry.longitude,
            nearestHospital.latitude,
            nearestHospital.longitude
          )
        : 1.4,
      suggestedAction:
        params.disasterType === 'Flood'
          ? 'Deploy swift-water rescue boats and establish elevated triage corridor along dry arterial bypass.'
          : params.disasterType === 'Earthquake'
            ? 'Dispatch Urban Search & Rescue (USAR) canine/acoustic teams and heavy debris clearance unit before ambulance entry.'
            : 'Deploy utility-clearance crew to clear downed lines/trees on main corridor and open coastal medical staging.',
      requiredResources:
        params.disasterType === 'Flood'
          ? ['2 Swift-Water Boats', '1 Paramedic Team', '60 Emergency Kits']
          : ['1 USAR Squad', '1 Debris Excavator', '2 Trauma Ambulances'],
      rationale: `Detected ${peopleCount} person(s) and ${damageBreakdown.severe} severe / ${damageBreakdown.moderate} moderate damage zones with ${blockedRoadCount} obstructed road segment(s). Nearest trauma care is ${nearestHospital?.name ?? 'District Trauma Hospital'}.`,
      approvalStatus: 'Pending Personnel Approval',
    },
    {
      id: `rec-${params.id}-2`,
      priorityRank: 2,
      priorityScore: severity === 'Critical' ? 79 : 61,
      zoneName: `${params.sector} — Evacuation & Shelter Corridor`,
      severity: severity === 'Critical' ? 'High' : 'Moderate',
      affectedPopulationEst: Math.max(peopleCount * 4, 24),
      roadAccessibility: blockedRoadCount > 0 ? 'Partially Blocked' : 'Clear',
      nearestAccessibleFacility:
        facilities.find((f) => f.category === 'shelter')?.name ??
        'Northridge Emergency Shelter',
      facilityDistanceKm: 1.1,
      suggestedAction:
        'Open secondary access route to elevated shelter and stage mobile medical & potable water distribution.',
      requiredResources: [
        '2 Evacuation Shuttles',
        '1 Mobile Generator',
        '120 Relief Rations',
      ],
      rationale:
        'Ensures displaced civilians and stranded vehicle occupants have verified clear egress away from secondary hazards.',
      approvalStatus: 'Pending Personnel Approval',
    },
  ];

  // Build map features combining detections, impact polygon, and facilities
  const latPad = 0.0024;
  const lonPad = 0.0031;
  const affectedPolygon: MapFeature = {
    id: `mf-poly-${params.id}`,
    category: 'affected_area',
    name: `${params.sector} Impact Zone`,
    description: `${params.disasterType} impact footprint derived from ${params.dataOrigin}`,
    latitude: finalizedTelemetry.latitude,
    longitude: finalizedTelemetry.longitude,
    severity,
    status: `${severity} Impact · ${params.affectedAreaSqKm ?? 1.8} sq km`,
    polygon: [
      [finalizedTelemetry.latitude + latPad, finalizedTelemetry.longitude - lonPad],
      [finalizedTelemetry.latitude + latPad, finalizedTelemetry.longitude + lonPad],
      [finalizedTelemetry.latitude - latPad, finalizedTelemetry.longitude + lonPad],
      [finalizedTelemetry.latitude - latPad, finalizedTelemetry.longitude - lonPad],
    ],
    isDemoData: params.dataOrigin === 'DEMO DATA',
  };

  const detectionMapFeatures: MapFeature[] = geoDetections
    .filter((d) => typeof d.latitude === 'number' && typeof d.longitude === 'number')
    .map((d) => {
      let category: MapFeature['category'] = 'damaged_building';
      if (d.category === 'People') category = 'detected_person';
      else if (d.category === 'Roads' || d.category === 'Vehicles')
        category = 'blocked_road';
      else if (d.category === 'Flood-Affected Region') category = 'affected_area';
      else if (d.category === 'Buildings' || d.category === 'Damaged Infrastructure') {
        category = 'damaged_building';
      }

      return {
        id: `mf-${d.id}`,
        category,
        name: d.label,
        description: `${d.category} · Confidence ${(d.confidence * 100).toFixed(0)}% · ${d.damageLevel}`,
        latitude: d.latitude!,
        longitude: d.longitude!,
        severity:
          d.damageLevel === 'Severe Damage'
            ? 'Critical'
            : d.damageLevel === 'Moderate Damage'
              ? 'High'
              : 'Moderate',
        status: d.damageLevel,
        isDemoData: params.dataOrigin === 'DEMO DATA',
      };
    });

  const facilityMapFeatures: MapFeature[] = facilities.map((f) => ({
    id: f.id,
    category: f.category,
    name: f.name,
    description: f.description,
    latitude: f.latitude,
    longitude: f.longitude,
    status: f.status,
    capacityOrUnits: f.capacityOrUnits,
    isDemoData: params.dataOrigin === 'DEMO DATA',
  }));

  const agentPipeline = buildSixAgentPipeline({
    disasterType: params.disasterType,
    mediaType: params.mediaType,
    dataOrigin: params.dataOrigin,
    detections: geoDetections,
    damageBreakdown,
    georeferencing: finalizedTelemetry,
    recommendations,
    activeStepLimit: 6,
  });

  return {
    id: params.id,
    title: params.title,
    sector: params.sector,
    disasterType: params.disasterType,
    mediaType: params.mediaType,
    mediaUrl: params.mediaUrl,
    fileName: params.fileName,
    dataOrigin: params.dataOrigin,
    severity,
    analyzedAt: finalizedTelemetry.capturedAt,
    affectedAreaSqKm: params.affectedAreaSqKm ?? 1.84,
    detectedPeopleCount: peopleCount,
    damagedBuildingsCount: geoDetections.filter(
      (d) =>
        (d.category === 'Buildings' || d.category === 'Damaged Infrastructure') &&
        d.damageLevel !== 'No Visible Damage'
    ).length,
    affectedVehiclesCount: geoDetections.filter((d) => d.category === 'Vehicles').length,
    availableResourcesCount:
      facilities.filter(
        (f) => f.category === 'emergency_resource' || f.category === 'relief_centre'
      ).length * 6,
    activeAlertsCount: severeDetections.length + blockedRoadCount,
    executiveSummary: params.executiveSummary,
    detections: geoDetections,
    damageBreakdown,
    damageEntries,
    georeferencing: finalizedTelemetry,
    mapFeatures: [affectedPolygon, ...detectionMapFeatures, ...facilityMapFeatures],
    agentPipeline,
    recommendations,
  };
}
