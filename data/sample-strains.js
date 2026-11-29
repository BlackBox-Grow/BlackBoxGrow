/* BlackBoxGreens — Phase 1 STARTER SAMPLE.
   Well-known foundation strains with commonly cited lineage only, so the network web has a skeleton.
   Values are marked low/medium confidence. Phase 2 replaces this with the fully researched library
   (ranges, confidence levels and sources for every field). */
window.BBG_SAMPLE_STRAINS = (function(){
  // [name, breeder, mother, father, extraParents[], mix[i,s,r], region, lat, lon, landrace?, lineageStatus, trigger]
  const R = [
    ["Afghani","Landrace",null,null,[],[100,0,0],"Hindu Kush (Afghanistan/Pakistan)",35.0,69.0,true,"landrace","photoperiod"],
    ["Hindu Kush","Landrace",null,null,[],[100,0,0],"Hindu Kush (Afghanistan/Pakistan)",36.0,71.0,true,"landrace","photoperiod"],
    ["Thai","Landrace",null,null,[],[0,100,0],"Thailand",15.0,101.0,true,"landrace","photoperiod"],
    ["Colombian Gold","Landrace",null,null,[],[0,100,0],"Colombia (Santa Marta)",11.0,-74.0,true,"landrace","photoperiod"],
    ["Acapulco Gold","Landrace",null,null,[],[0,100,0],"Mexico (Guerrero)",16.9,-99.9,true,"landrace","photoperiod"],
    ["Mexican","Landrace",null,null,[],[0,100,0],"Mexico",23.0,-102.0,true,"landrace","photoperiod"],
    ["South Indian","Landrace",null,null,[],[0,100,0],"Southern India",10.0,77.0,true,"landrace","photoperiod"],
    ["Durban Poison","Landrace",null,null,[],[0,100,0],"South Africa (Durban)",-29.9,31.0,true,"landrace","photoperiod"],
    ["Brazilian","Landrace",null,null,[],[0,100,0],"Brazil",-10.0,-52.0,true,"landrace","photoperiod"],
    ["Ruderalis","Wild population",null,null,[],[0,0,100],"Central Asia / Russia",50.0,68.0,true,"landrace","autoflower"],
    ["Skunk #1","Sacred Seeds","Afghani","Acapulco Gold",["Colombian Gold"],[35,65,0],"California, USA",37.0,-120.0,false,"known","photoperiod"],
    ["Northern Lights","Unknown (Sensi Seeds line)","Afghani","Thai",[],[90,10,0],"Pacific Northwest, USA",47.5,-122.3,false,"disputed","photoperiod"],
    ["Haze","Haze Brothers","Colombian Gold","Mexican",["Thai","South Indian"],[10,90,0],"Santa Cruz, California, USA",37.0,-122.0,false,"known","photoperiod"],
    ["Super Silver Haze","Green House Seeds","Skunk #1","Northern Lights",["Haze"],[20,80,0],"Netherlands",52.4,4.9,false,"known","photoperiod"],
    ["Jack Herer","Sensi Seeds","Haze","Northern Lights",["Shiva Skunk"],[45,55,0],"Netherlands",52.4,4.9,false,"known","photoperiod"],
    ["Shiva Skunk","Sensi Seeds","Northern Lights","Skunk #1",[],[80,20,0],"Netherlands",52.4,4.9,false,"known","photoperiod"],
    ["White Widow","Green House Seeds","Brazilian","South Indian",[],[60,40,0],"Netherlands",52.4,4.9,false,"disputed","photoperiod"],
    ["Blueberry","DJ Short","Afghani","Thai",[],[80,20,0],"Oregon, USA",44.0,-123.0,false,"disputed","photoperiod"],
    ["Blue Dream","Unknown (Santa Cruz)","Blueberry","Haze",[],[40,60,0],"California, USA",36.9,-122.0,false,"known","photoperiod"],
    ["Chemdawg","Chemdog (clone-only)",null,null,[],[45,55,0],"Massachusetts / Colorado, USA",42.4,-71.4,false,"unknown","photoperiod"],
    ["OG Kush","Josh D (clone selection)","Chemdawg","Hindu Kush",[],[55,45,0],"Florida / California, USA",27.9,-82.5,false,"disputed","photoperiod"],
    ["Sour Diesel","Unknown (East Coast)","Chemdawg","Super Skunk",[],[30,70,0],"New York, USA",40.7,-74.0,false,"disputed","photoperiod"],
    ["Super Skunk","Sensi Seeds","Skunk #1","Afghani",[],[80,20,0],"Netherlands",52.4,4.9,false,"known","photoperiod"],
    ["Girl Scout Cookies","Cookie Fam","OG Kush","Durban Poison",[],[60,40,0],"San Francisco Bay Area, USA",37.8,-122.3,false,"known","photoperiod"],
    ["Sunset Sherbet","Mr. Sherbinski","Girl Scout Cookies","Pink Panties",[],[85,15,0],"San Francisco, USA",37.8,-122.4,false,"known","photoperiod"],
    ["Thin Mint GSC","Cookie Fam","Girl Scout Cookies",null,[],[60,40,0],"San Francisco Bay Area, USA",37.8,-122.3,false,"known","photoperiod"],
    ["Gelato","Cookie Fam / Sherbinski","Sunset Sherbet","Thin Mint GSC",[],[55,45,0],"San Francisco, USA",37.8,-122.4,false,"known","photoperiod"],
    ["Lowryder","The Joint Doctor","Northern Lights","Ruderalis",["William's Wonder"],[45,25,30],"Canada / USA",49.3,-123.1,false,"disputed","autoflower"]
  ];
  const nul = () => ({min:null,max:null,avg:null,confidence:"unknown",sources:[]});
  const rng = () => ({min:null,max:null,confidence:"unknown",sources:[]});
  return R.map(r => {
    const [name,breeder,mother,father,extra,mix,region,lat,lon,landrace,status,trigger] = r;
    return {
      identity:{name,aliases:[],breeder,selection_or_cut:null,other_versions:[],seed_types_available:[],generation:landrace?"landrace":"unknown",is_landrace:landrace,is_clone_only:/clone/i.test(breeder),release_year:null},
      lineage:{status,mother:{name:mother,breeder:null},father:{name:father,breeder:null},alternate_lineages:[],
        extra_parents:extra,landrace_ancestors:[],kannapedia_id:null,confidence:status==="known"?"medium":status==="landrace"?"medium":"low",sources:[],notes:extra.length?("Also contains: "+extra.join(", ")):null},
      chemotype:{type:name==="Ruderalis"?null:"I",bt_bd_genotype:null,thc_pct:nul(),cbd_pct:nul(),cbg_pct:nul(),thcv_pct:nul(),thc_cbd_ratio:null,notes:null},
      terpenes:{dominant:[],total_terpenes_pct:rng(),aroma:[],flavor:[],notes:null},
      street_profile:{species_mix:{indica:mix[0],sativa:mix[1],ruderalis:mix[2]},label:null,leaf_type:null,reported_effects:[],confidence:"low",sources:[]},
      growth:{flowering_trigger:trigger,autoflower_genetics:trigger==="autoflower"?"auto/auto":null,flowering_weeks:rng(),seed_to_harvest_days:rng(),outdoor_harvest_window:null,
        height_indoor_cm:rng(),height_outdoor_cm:rng(),stretch:null,yield_indoor_g_per_m2:rng(),yield_outdoor_g_per_plant:rng(),difficulty_1to5:null,best_environments:[],climate_notes:null,feeding_notes:null,structure_notes:null},
      resistance:{mold_bud_rot_1to5:null,powdery_mildew_1to5:null,pests_1to5:null,cold_1to5:null,heat_1to5:null,drought_1to5:null,hermaphrodite_risk:null,confidence:"unknown",sources:[],notes:null},
      origin:{geographic_region:region,countries:[],map_point:{lat,lon},confidence:"medium",sources:[],notes:null},
      breeding_profile:{stability_1to5:landrace?4:null,known_phenotypes:[],notable_dominant_traits:[],good_parent_for:[],notes:null},
      user_fields:{tags:["starter-sample"],potential_crossing:false,personal_notes:null},
      _sample:true
    };
  });
})();
