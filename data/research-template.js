/* BlackBoxGrow AI strain research template v3 (download from Settings) */
window.BBG_RESEARCH_TEMPLATE = {
 "bbg_research_template": 3,
 "template": "BlackBoxGrow Strain Research Template v3",
 "for": "AI assistants. The user hands you this file; you run the whole research process from it.",
 "ai_workflow": {
  "step_1_greet": "Tell the user in one or two sentences that you'll research strains using this template, that you'll fill out 42 data fields per strain plus any extra data found, and grade each result.",
  "step_2_ask_strains": {
   "say_to_user": "Which strain or strains do you want researched? You can list as many as you like.",
   "then": "Save the list in the exact order given. Do not add, drop or reorder strains."
  },
  "step_3_ask_sources": {
   "say_to_user": "Which sources should I use? Pick any (I'll use only what you choose):",
   "options_to_show_user": [
    "1. Leafly: lineage, THC/CBD, terpenes, effects and flavors from reviewers, ratings",
    "2. AllBud: lineage, THC ranges, effects (its THC/CBD numbers often run high)",
    "3. SeedFinder: breeders, family trees, flowering time, seed versions",
    "4. Kannapedia: DNA test results and chemotype (lab data)",
    "5. Breeder websites: official lineage, flowering, height, yield",
    "6. Weedmaps: aliases and lineage claims",
    "7. CannaLib: THC ranges from lab tests",
    "8. Other: tell me which site"
   ],
   "default_if_user_skips": "Leafly only",
   "then": "Repeat the chosen sources back to the user in one line and start."
  },
  "step_4_research": "For each strain, in order, fill out one copy of record_template using ONLY the chosen sources. Follow research_rules.",
  "step_5_grade": "Grade each finished record with the grading section.",
  "step_6_deliver": [
   "Give the user a short readable summary per strain: name, grade, lineage, THC/CBD, top effects, flowering time, and anything notable from other_data.",
   "Then give the full results as ONE JSON code block in exactly this shape, so the user can import it into BlackBoxGrow: {\"bbg_research_results\": 3, \"results\": [ ...one filled record_template per strain... ], \"batch_summary\": { ...batch_summary_template filled... }}",
   "Tell the user: save that block as a .json file, then in BlackBoxGrow go to Strains > Import (or Settings > Import file).",
   "List any strains you could not find or identify, and why."
  ],
  "step_7_offer_next": "Ask whether the user wants to retry missing strains with additional sources."
 },
 "source_notes": {
  "Leafly": {
   "id": "LF",
   "source_grade": "B",
   "url": "https://www.leafly.com/strains/",
   "good_for": "lineage, THC/CBD reference values, terpenes, reviewer effects/flavors %, ratings, some grow info"
  },
  "AllBud": {
   "id": "AB",
   "source_grade": "C",
   "url": "https://www.allbud.com/",
   "good_for": "lineage, THC ranges, effects. Note: THC/CBD values have run high vs Leafly"
  },
  "SeedFinder": {
   "id": "SF",
   "source_grade": "B",
   "url": "https://en.seedfinder.eu/",
   "good_for": "breeder, genealogy trees, flowering time, seed versions"
  },
  "Weedmaps": {
   "id": "WM",
   "source_grade": "C",
   "url": "https://weedmaps.com/strains/",
   "good_for": "aliases, lineage claims, same-name warnings"
  },
  "CannaLib": {
   "id": "CL",
   "source_grade": "C",
   "url": "",
   "good_for": "lab-test THC ranges across samples"
  },
  "Kannapedia (DNA)": {
   "id": "KP",
   "source_grade": "A",
   "url": "https://kannapedia.net/",
   "good_for": "DNA IDs, chemotype, genetic relatives (real lab data)"
  },
  "Breeder websites": {
   "id": "BR",
   "source_grade": "A",
   "url": "",
   "good_for": "official lineage, flowering, height, yield, autoflower info"
  },
  "Other": {
   "id": "OT",
   "source_grade": "C or D: judge by what the site is",
   "url": "",
   "good_for": "any site the user names; say what kind of site it is"
  }
 },
 "if_sources_disagree": "Prefer lab/DNA and breeder data, then Leafly, then the others. Always record the disagreement in other_data.conflicts.",
 "research_rules": [
  "Use ONLY the sources the user chose in step_3. Never fill a field from memory or from another source.",
  "Research strains strictly in list order. Do not skip, reorder or add strains.",
  "Write \"Unknown\" for anything the selected sources do not show. Never guess, estimate or infer.",
  "Every filled field must carry its source id(s) (e.g. [\"LF\"]).",
  "Match the exact strain name. If the source lists the name as an alias of another page, record that page and say so in 'identity_match'. Never substitute a similar-named strain.",
  "If several different plants share the name (different breeders or crosses), record each one under other_data.versions. Do not merge them.",
  "Reviewer percentages are '% of reviewers', not lab results. Label them that way.",
  "Do not mark a parent as Mother or Father unless the source states which is which. Otherwise put the cross in field 8 and leave 6 and 7 as 'Unknown (order not stated)'.",
  "Record source conflicts instead of picking one silently (field 8 for lineage, other_data.conflicts for numbers).",
  "Include the exact page URL and the date checked for every source used.",
  "Browse slowly and manually; respect each site's terms. No bulk scraping, no bypassing blocks. If a page is blocked, mark the strain 'Blocked' and move on."
 ],
 "record_template": {
  "strain": "",
  "identity_match": "exact | alias (page name: ...) | pending identity | not found",
  "fields": {
   "identity": {
    "01_strain_name": {
     "value": "",
     "source": [],
     "note": ""
    },
    "02_also_known_as": {
     "value": [],
     "source": [],
     "note": ""
    },
    "03_breeder": {
     "value": "",
     "source": [],
     "note": ""
    },
    "04_generation": {
     "value": "",
     "source": [],
     "note": "landrace, F1, IBL, polyhybrid, S1, BX, clone-only..."
    },
    "05_type_label": {
     "value": "",
     "source": [],
     "note": "indica / sativa / hybrid as the source states it"
    }
   },
   "lineage": {
    "06_mother": {
     "value": "",
     "source": [],
     "note": "only if the source names the mother"
    },
    "07_father": {
     "value": "",
     "source": [],
     "note": "only if the source names the father"
    },
    "08_other_or_alternate_lineages": {
     "value": [],
     "source": [],
     "note": "crosses with unstated order, and any conflicting lineages from other sources"
    },
    "09_known_children": {
     "value": [],
     "source": [],
     "note": ""
    },
    "10_kannapedia_dna_id": {
     "value": "",
     "source": [],
     "note": "e.g. RSP12345"
    }
   },
   "chemistry": {
    "11_chemotype": {
     "value": "",
     "source": [],
     "note": "Type I (THC), II (mixed), III (CBD), IV (CBG)"
    },
    "12_bt_bd_genotype": {
     "value": "",
     "source": [],
     "note": ""
    },
    "13_thc_pct": {
     "value": "",
     "source": [],
     "note": "single value or range; say if catalog value vs lab"
    },
    "14_cbd_pct": {
     "value": "",
     "source": [],
     "note": ""
    },
    "15_cbg_or_minor_cannabinoids": {
     "value": "",
     "source": [],
     "note": ""
    }
   },
   "terpenes": {
    "16_dominant_terpenes_ordered": {
     "value": [],
     "source": [],
     "note": "most to least"
    },
    "17_terpene_percentages_lab_only": {
     "value": "",
     "source": [],
     "note": "lab percentages only; otherwise Unknown"
    }
   },
   "smell_and_taste": {
    "18_aroma": {
     "value": [],
     "source": [],
     "note": ""
    },
    "19_flavor_reviewer_pct": {
     "value": [],
     "source": [],
     "note": "e.g. [\"Orange 46%\", \"Citrus 42%\"]"
    }
   },
   "feel_user_reported": {
    "20_top_effects_reviewer_pct": {
     "value": [],
     "source": [],
     "note": "e.g. [\"Happy 64%\"]"
    },
    "21_negative_effects_reviewer_pct": {
     "value": [],
     "source": [],
     "note": "e.g. [\"Dry mouth 35%\"]"
    },
    "22_helps_with_reviewer_pct": {
     "value": [],
     "source": [],
     "note": "reviewer-reported, not medical advice"
    },
    "23_calming_energizing": {
     "value": "",
     "source": [],
     "note": "calming / balanced / energizing"
    },
    "24_rating_and_count": {
     "value": "",
     "source": [],
     "note": "e.g. 4.3 · 379 ratings"
    }
   },
   "street_profile": {
    "25_indica_sativa_ruderalis_mix_pct": {
     "value": "",
     "source": [],
     "note": "e.g. 70/30/0"
    }
   },
   "growth": {
    "26_flowering_time": {
     "value": "",
     "source": [],
     "note": "weeks or days"
    },
    "27_flowering_trigger": {
     "value": "",
     "source": [],
     "note": "photoperiod / autoflower / fast version"
    },
    "28_stretch": {
     "value": "",
     "source": [],
     "note": "low / medium / high"
    },
    "29_difficulty": {
     "value": "",
     "source": [],
     "note": "1-5 or the source's words"
    },
    "30_indoor_height_cm": {
     "value": "",
     "source": [],
     "note": ""
    },
    "31_indoor_yield_g_m2": {
     "value": "",
     "source": [],
     "note": ""
    },
    "32_outdoor_yield_g_plant": {
     "value": "",
     "source": [],
     "note": ""
    },
    "33_grow_notes": {
     "value": [],
     "source": [],
     "note": "topping, SOG/SCROG, climate, feeding..."
    }
   },
   "resistance": {
    "34_bud_rot_mold": {
     "value": "",
     "source": [],
     "note": "1-5 or source wording"
    },
    "35_powdery_mildew": {
     "value": "",
     "source": [],
     "note": ""
    },
    "36_pests": {
     "value": "",
     "source": [],
     "note": ""
    },
    "37_herm_risk": {
     "value": "",
     "source": [],
     "note": ""
    }
   },
   "origin": {
    "38_geographic_region": {
     "value": "",
     "source": [],
     "note": ""
    },
    "39_map_point": {
     "value": "",
     "source": [],
     "note": "city/region or lat,long"
    }
   },
   "breeding": {
    "40_stability": {
     "value": "",
     "source": [],
     "note": "1-5 or source wording"
    }
   },
   "sources": {
    "41_source_urls_and_dates": {
     "value": [
      {
       "source": "",
       "url": "",
       "checked": "YYYY-MM-DD"
      }
     ],
     "note": ""
    },
    "42_research_status": {
     "value": "",
     "note": "Done | Partial | Pending identity | Not found | Blocked"
    }
   }
  },
  "other_data": {
   "instructions": "Anything useful the selected sources show that does not fit the 42 fields. Keep each item source-labeled.",
   "versions": [
    {
     "name": "",
     "breeder": "",
     "lineage": "",
     "source": [],
     "note": "same-name plants that are genetically different"
    }
   ],
   "conflicts": [
    {
     "field": "",
     "values": [
      {
       "value": "",
       "source": ""
      }
     ],
     "note": ""
    }
   ],
   "awards": [],
   "history_and_story": "",
   "phenotypes": [],
   "seed_availability": [],
   "cultivation_extras": [],
   "warnings": [],
   "misc": []
  },
  "grade": {
   "fields_filled": 0,
   "fields_total": 42,
   "completeness_pct": 0,
   "source_strength": "",
   "identity_confidence": "",
   "conflict_count": 0,
   "letter_grade": "",
   "grade_reason": ""
  }
 },
 "grading": {
  "how_to_grade": "Grade each record after its research is finished. Show the numbers and a one-line reason.",
  "fields_filled": "Count fields 1-41 whose value is not 'Unknown' or empty, plus field 42 when it is set. Max 42.",
  "completeness_pct": "fields_filled / 42 x 100, rounded.",
  "source_strength": {
   "strong": "lab or DNA data (Kannapedia, lab COA) or the original breeder backs lineage and chemistry",
   "good": "a major database page with many reviews (100+) backs the key fields",
   "weak": "few reviews (<20), a product/menu page, or a single minor source",
   "none": "nothing found"
  },
  "identity_confidence": {
   "high": "exact name match on the source page",
   "medium": "matched through a listed alias",
   "low": "same-name ambiguity, or multiple versions with no breeder given",
   "none": "pending identity / not found"
  },
  "letter_grade": {
   "A": "completeness 75%+, source strength strong or good, identity high, no unresolved conflicts",
   "B": "completeness 50-74%, source good or better, identity high or medium",
   "C": "completeness 30-49%, or source weak, or conflicts left unresolved",
   "D": "completeness under 30%, or identity low",
   "F": "not found, blocked, or identity unresolved"
  },
  "rule": "When the criteria point to different grades, use the lowest one."
 },
 "batch_summary_template": {
  "strains_submitted": 0,
  "done": 0,
  "partial": 0,
  "pending_identity": [],
  "not_found": [],
  "blocked": [],
  "grade_counts": {
   "A": 0,
   "B": 0,
   "C": 0,
   "D": 0,
   "F": 0
  },
  "sources_used": [],
  "notes": ""
 },
 "results": [],
 "source_grades": {
  "A": "lab, DNA or original breeder data (KP, BR, lab COA)",
  "B": "large curated database (LF, SF)",
  "C": "aggregator, menu or smaller site (AB, WM, CL)",
  "D": "unverified or AI general knowledge"
 },
 "how_to_use_for_people": [
  "1. Download this file from BlackBoxGrow (Settings > Research template).",
  "2. Open your AI (Claude, ChatGPT, Gemini...), attach this file and say: Run this template.",
  "3. Answer its two questions: which strains, and which sources.",
  "4. Save the JSON it gives back as a .json file and import it into BlackBoxGrow. Strains already in your library get the new data added; new strains are created."
 ]
};
