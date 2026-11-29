window.BBG_TEMPLATE_FILE = {
 "_blackbox_greens": {
  "file_type": "strain_research_template",
  "schema_version": "1.0",
  "app": "BlackBoxGreens",
  "how_to_use": [
   "1. Upload this file to your AI (Claude, ChatGPT, Gemini, or any other).",
   "2. Type the strain you want, e.g.: 'Fill this out for Blue Dream by Humboldt Seed Organization.' Add the breeder if you know it.",
   "3. The AI researches the strain and sends back this same file, filled in.",
   "4. Save the reply as a .json file and import it in BlackBoxGreens (Strains > Import .json). You can review and edit every field after import."
  ]
 },
 "ai_instructions": {
  "role": "You are a careful cannabis genetics and cultivation researcher filling out a strain record for BlackBoxGreens, a breeding and grow-diary app. Accuracy matters more than completeness: an honest null is better than a confident guess.",
  "task": "The user will name one or more strains. Research each one and return this entire file with the 'strains' array filled in, one object per strain, following 'strain_template' exactly. Keep every key, even when the value is null.",
  "before_you_start": [
   "If the strain name matches several different breeders or cuts (e.g. 'Blue Dream' from different seed companies, or 'Gelato #33' vs '#41') and the user did not say which one, ask the user which one they mean before researching. If you cannot ask, pick the most widely known version, name it in 'identity.breeder', and list the other versions in 'identity.other_versions'.",
   "If you can browse the web, do so and cite real URLs. If you cannot browse, say so in 'meta.research_method', fill only what you are confident about from your own knowledge, mark those values with source type 'model_knowledge', and set their confidence no higher than 'low'."
  ],
  "research_sources_in_priority_order": [
   "1. Kannapedia (kannapedia.net): DNA-tested strain relationships and chemotype (BT/BD) results. Highest trust for lineage and chemotype.",
   "2. Lab test results / certificates of analysis (COAs) and peer-reviewed studies. Highest trust for cannabinoid and terpene numbers.",
   "3. The original breeder's own website or seed listing. Trusted for lineage, flowering time, seed type, and generation; breeder potency claims are often optimistic.",
   "4. Lineage databases: SeedFinder (seedfinder.eu) and PhenoDB (phenodb.eu). Good for family trees; treat as medium trust.",
   "5. Reputable seed banks and grow journals with many reports.",
   "6. Crowd sites (Leafly, AllBud, Wikileaf, forums). Lowest trust; use only to fill gaps or for reported effects and aroma."
  ],
  "confidence_levels": {
   "high": "Confirmed by DNA testing, multiple independent lab COAs, or peer-reviewed research.",
   "medium": "Stated by the original breeder, or by one lab result, or consistent across several reputable databases.",
   "low": "Single unverified source, crowd reports, or the AI's own knowledge without a source.",
   "disputed": "Reputable sources disagree. Put the most common value in the field and list the alternatives in the matching notes field.",
   "unknown": "No reliable information found. Leave the value null."
  },
  "rules": [
   "NEVER invent values, sources, or URLs. If you cannot find something, use null and confidence 'unknown'.",
   "Give numbers as ranges (min/max) plus a typical average when sources support one. Strain potency varies by cut, grower, and lab.",
   "THC means total THC as percent of dry flower weight (THCA x 0.877 + delta-9 THC) when a lab reports it that way. Same convention for CBD, CBG, THCV.",
   "Use metric units only (cm, g, g/m2, days, weeks, degrees C). The app converts to imperial for display.",
   "Chemotype is the primary scientific classification: Type I = THC-dominant (BT/BT), Type II = balanced THC:CBD (BT/BD), Type III = CBD-dominant (BD/BD), Type IV = CBG-dominant. Assign it from cannabinoid data, not from the indica/sativa label.",
   "The indica/sativa/ruderalis percentages are a street/morphology label (plant shape, leaf width, flowering time), not a chemical or genetic measurement. Report breeder-stated percentages if they exist; otherwise estimate from morphology and lineage and set confidence 'low'. The three values must add up to 100.",
   "Autoflowering is a recessive trait. Set 'growth.flowering_trigger' to 'autoflower' only if the strain itself autoflowers. A photoperiod strain with autoflower ancestry may be a 'carrier'.",
   "Same name from different breeders = different strains. Never merge data from different breeders' versions into one record.",
   "Resistance and difficulty ratings use a 1-5 scale (1 = very poor / very easy, 5 = excellent / very hard, as labeled per field). Base them on breeder claims and grower reports and set confidence accordingly.",
   "For lineage, give the most widely accepted parents. If the breeder kept the lineage secret or sources conflict, set 'lineage.status' to 'secret' or 'disputed' and explain in 'lineage.notes'.",
   "List every source you actually used in 'sources', with its type. Each field's 'sources' array holds the matching source IDs (e.g. ['S1','S3']).",
   "Fill 'meta.unverified_fields' with the paths of fields you were least sure about, so the user knows what to double-check."
  ],
  "output_rules": [
   "Return ONLY valid JSON: the whole file, with 'strains' filled in. No text before or after it, no comments, no trailing commas.",
   "If your interface supports it, return it as a downloadable .json file named after the strain (e.g. blue-dream_humboldt.json). Otherwise put it in a single code block.",
   "Leave '_blackbox_greens', 'ai_instructions', and 'strain_template' unchanged so the file can be reused.",
   "If the user asks for several strains, add one object per strain to the 'strains' array."
  ]
 },
 "strain_template": {
  "identity": {
   "name": null,
   "aliases": [],
   "breeder": null,
   "selection_or_cut": null,
   "other_versions": [],
   "seed_types_available": [],
   "generation": null,
   "is_landrace": false,
   "is_clone_only": false,
   "release_year": null,
   "_field_guide": {
    "name": "Main strain name as the breeder writes it.",
    "aliases": "Other names or spellings (e.g. 'GSC' for Girl Scout Cookies).",
    "breeder": "Original breeder or seed company of THIS version.",
    "selection_or_cut": "Named phenotype or clone cut if relevant (e.g. 'Triangle Cut', '#33'). Null if not applicable.",
    "other_versions": "Other breeders' versions with the same name, as strings like 'Blue Dream (Breeder X)'.",
    "seed_types_available": "Any of: 'regular', 'feminized', 'autoflower', 'clone_only'.",
    "generation": "One of: 'landrace', 'IBL', 'F1', 'F2', 'F3', 'F4', 'F5', 'F6+', 'BX1', 'BX2', 'BX3', 'S1', 'S2', 'polyhybrid', 'unknown'.",
    "release_year": "Year first released, as a number."
   }
  },
  "lineage": {
   "status": null,
   "mother": {
    "name": null,
    "breeder": null
   },
   "father": {
    "name": null,
    "breeder": null
   },
   "extra_parents": [],
   "alternate_lineages": [],
   "landrace_ancestors": [],
   "kannapedia_id": null,
   "confidence": "unknown",
   "sources": [],
   "notes": null,
   "_field_guide": {
    "status": "One of: 'known', 'disputed', 'secret', 'unknown', 'landrace' (no parents).",
    "mother/father": "Parent strains. Use the seed/pollen parent order if known; if not, put them in any order and say so in notes.",
    "alternate_lineages": "Other claimed parent pairs, as strings like 'Chemdawg x Hindu Kush'.",
    "landrace_ancestors": "Landraces somewhere in the family tree (e.g. 'Afghani', 'Thai', 'Durban Poison').",
    "kannapedia_id": "Kannapedia RSP number if the strain has been DNA-tested there (e.g. 'RSP10123').",
    "extra_parents": "Additional parents for 3-way or 4-way crosses (e.g. Skunk #1 = Afghani x Acapulco Gold x Colombian Gold: put the third here)."
   }
  },
  "chemotype": {
   "type": null,
   "bt_bd_genotype": null,
   "thc_pct": {
    "min": null,
    "max": null,
    "avg": null,
    "confidence": "unknown",
    "sources": []
   },
   "cbd_pct": {
    "min": null,
    "max": null,
    "avg": null,
    "confidence": "unknown",
    "sources": []
   },
   "cbg_pct": {
    "min": null,
    "max": null,
    "avg": null,
    "confidence": "unknown",
    "sources": []
   },
   "thcv_pct": {
    "min": null,
    "max": null,
    "avg": null,
    "confidence": "unknown",
    "sources": []
   },
   "thc_cbd_ratio": null,
   "notes": null,
   "_field_guide": {
    "type": "One of: 'I', 'II', 'III', 'IV'. See rules.",
    "bt_bd_genotype": "One of: 'BT/BT', 'BT/BD', 'BD/BD', 'B0/B0', or null if not DNA-tested. Only fill from DNA testing (e.g. Kannapedia) or a clear chemotype result.",
    "thc_cbd_ratio": "Text like '20:1' or '1:1'."
   }
  },
  "terpenes": {
   "dominant": [
    {
     "name": null,
     "rank": 1,
     "pct_min": null,
     "pct_max": null,
     "confidence": "unknown",
     "sources": []
    }
   ],
   "total_terpenes_pct": {
    "min": null,
    "max": null,
    "confidence": "unknown",
    "sources": []
   },
   "aroma": [],
   "flavor": [],
   "notes": null,
   "_field_guide": {
    "dominant": "Up to 5 terpenes in order of amount (myrcene, limonene, caryophyllene, pinene, terpinolene, linalool, humulene, ocimene, etc.). Percent fields only if lab data exists; otherwise null with name and rank only.",
    "aroma / flavor": "Short descriptors like 'gas', 'citrus', 'earthy', 'berry', 'pine', 'skunk'."
   }
  },
  "street_profile": {
   "species_mix": {
    "indica": null,
    "sativa": null,
    "ruderalis": null
   },
   "label": null,
   "leaf_type": null,
   "reported_effects": [],
   "confidence": "unknown",
   "sources": [],
   "_field_guide": {
    "species_mix": "Percentages that add up to 100. A street/morphology label, not chemistry. See rules.",
    "label": "Common label, e.g. 'indica-dominant hybrid', 'sativa', 'balanced hybrid'.",
    "leaf_type": "One of: 'broad' (BLD), 'narrow' (NLD), 'mixed', or null.",
    "reported_effects": "User-reported effects (e.g. 'relaxing', 'uplifting'). Crowd data: keep confidence 'low' unless a study supports it."
   }
  },
  "growth": {
   "flowering_trigger": null,
   "autoflower_genetics": null,
   "flowering_weeks": {
    "min": null,
    "max": null,
    "confidence": "unknown",
    "sources": []
   },
   "seed_to_harvest_days": {
    "min": null,
    "max": null,
    "confidence": "unknown",
    "sources": []
   },
   "outdoor_harvest_window": null,
   "height_indoor_cm": {
    "min": null,
    "max": null,
    "confidence": "unknown",
    "sources": []
   },
   "height_outdoor_cm": {
    "min": null,
    "max": null,
    "confidence": "unknown",
    "sources": []
   },
   "stretch": null,
   "yield_indoor_g_per_m2": {
    "min": null,
    "max": null,
    "confidence": "unknown",
    "sources": []
   },
   "yield_outdoor_g_per_plant": {
    "min": null,
    "max": null,
    "confidence": "unknown",
    "sources": []
   },
   "difficulty_1to5": null,
   "best_environments": [],
   "climate_notes": null,
   "feeding_notes": null,
   "structure_notes": null,
   "_field_guide": {
    "flowering_trigger": "One of: 'photoperiod', 'autoflower', 'fast_version' (photoperiod with some ruderalis, flowers early).",
    "autoflower_genetics": "One of: 'auto/auto' (autoflowers), 'carrier' (photoperiod carrying one auto copy), 'photo/photo', or null if unknown.",
    "flowering_weeks": "Weeks of flowering after switching to 12/12. Photoperiod strains.",
    "seed_to_harvest_days": "Total days from seed. Mainly for autoflowers.",
    "outdoor_harvest_window": "Text like 'late September to mid October (Northern Hemisphere)'.",
    "stretch": "One of: 'low' (under 1.5x), 'medium' (1.5-2x), 'high' (over 2x) height gain after flip.",
    "difficulty_1to5": "1 = very easy, 5 = very hard.",
    "best_environments": "Any of: 'indoor', 'outdoor', 'greenhouse'."
   }
  },
  "resistance": {
   "mold_bud_rot_1to5": null,
   "powdery_mildew_1to5": null,
   "pests_1to5": null,
   "cold_1to5": null,
   "heat_1to5": null,
   "drought_1to5": null,
   "hermaphrodite_risk": null,
   "confidence": "unknown",
   "sources": [],
   "notes": null,
   "_field_guide": {
    "*_1to5": "1 = very susceptible, 5 = very resistant. Dense broad-leaf (Afghan-type) buds are usually more prone to bud rot.",
    "hermaphrodite_risk": "One of: 'low', 'medium', 'high', or null."
   }
  },
  "origin": {
   "geographic_region": null,
   "countries": [],
   "map_point": {
    "lat": null,
    "lon": null
   },
   "confidence": "unknown",
   "sources": [],
   "notes": null,
   "_field_guide": {
    "geographic_region": "Where the strain or its main landrace ancestry comes from, e.g. 'Hindu Kush (Afghanistan/Pakistan)', 'California, USA', 'Netherlands'.",
    "map_point": "Approximate latitude/longitude of that region for the app's origin map (rough is fine, 1 decimal place)."
   }
  },
  "breeding_profile": {
   "stability_1to5": null,
   "known_phenotypes": [],
   "notable_dominant_traits": [],
   "good_parent_for": [],
   "notes": null,
   "_field_guide": {
    "stability_1to5": "How uniform its seeds are. 1 = very variable (polyhybrid), 5 = very uniform (IBL/landrace).",
    "known_phenotypes": "Named or commonly described phenos, as objects: { \"name\": \"...\", \"description\": \"...\" }.",
    "notable_dominant_traits": "Traits breeders report it passes on strongly to offspring (e.g. 'frost/resin', 'short flowering', 'gas terpenes').",
    "good_parent_for": "What breeders commonly use it to add to a cross (e.g. 'yield', 'mold resistance', 'potency')."
   }
  },
  "user_fields": {
   "tags": [],
   "potential_crossing": false,
   "personal_notes": null,
   "_field_guide": {
    "all": "Leave these empty. The user fills them in BlackBoxGreens."
   }
  }
 },
 "strains": [],
 "sources": [],
 "_sources_guide": {
  "format": "One object per source actually used: { \"id\": \"S1\", \"title\": \"...\", \"url\": \"https://...\" or null, \"type\": \"dna_test | lab_coa | peer_reviewed | breeder | database | seed_bank | crowd | model_knowledge\", \"accessed\": \"YYYY-MM-DD\" }. Reference these IDs in each field's 'sources' array."
 },
 "meta": {
  "researched_by": null,
  "research_method": null,
  "research_date": null,
  "data_completeness_pct": null,
  "unverified_fields": [],
  "warnings": [],
  "_field_guide": {
   "researched_by": "AI name/model, e.g. 'Claude', 'ChatGPT', 'Gemini'.",
   "research_method": "'web_browsing' or 'model_knowledge_only'.",
   "data_completeness_pct": "Rough percent of template fields you could fill, 0-100.",
   "unverified_fields": "Paths of fields to double-check, e.g. 'chemotype.thc_pct', 'lineage.father'.",
   "warnings": "Anything the user should know, e.g. 'Several breeders sell this name; researched the Humboldt version.'"
  }
 }
};
