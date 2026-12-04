// Bazaar v6.1 general single-card cropped-image localization fallback.
// This does not turn a mere aspect ratio into verified card ground truth.
// Only if the v4 detector returns ZERO regions on a small portrait crop,
// offer the entire image as a *provisional* candidate to the unchanged
// full-catalogue 4x4/16px/32px matcher. Preserve normal boards untouched.
function bzSingleCardCropRegionV61(localized){
  if(!localized||!Array.isArray(localized.regions)||localized.regions.length!==0)return null;
  const w=localized.width,h=localized.height;
  if(!Number.isInteger(w)||!Number.isInteger(h)||
     w<160||w>720||h<260||h>1200)return null;
  const aspect=w/h;
  if(aspect<.42||aspect>.78)return null;
  return {
    region_id:"region-01",
    bbox:{x:0,y:0,width:w,height:h},
    source:"provisional_single_card_crop_v61",
    provisional:true,
    identity_verified:false,
    localization_method:"portrait_image_geometry_fallback_v61"
  };
}
