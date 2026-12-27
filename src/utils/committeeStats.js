// Committees recorded before types existed have none until they are edited.
export const COMMITTEE_TYPES = ['TNR', 'جهاز'];

export function getCommitteeCounts(committee) {
  const males = Number(committee.malesCount) || 0;
  const females = Number(committee.femalesCount) || 0;
  const total = Number(committee.count ?? committee.totalDogs ?? (males + females)) || 0;
  return { males, females, total };
}

export function sumCommitteeCounts(committees) {
  return committees.reduce((sum, committee) => {
    const { males, females, total } = getCommitteeCounts(committee);
    return { males: sum.males + males, females: sum.females + females, total: sum.total + total };
  }, { males: 0, females: 0, total: 0 });
}

export function getCommitteeDoctors(committee) {
  const doctors = Array.isArray(committee.doctors) ? committee.doctors.filter(Boolean) : [];
  if (doctors.length > 0) return doctors;
  return committee.doctorInCharge ? [committee.doctorInCharge] : [];
}

// Full images load on demand; until then the summary carries small previews.
export function getCommitteePhotos(committee) {
  const loaded = Array.isArray(committee.images);
  const photos = loaded ? committee.images : committee.imagePreviews;
  return {
    loaded,
    photos: Array.isArray(photos) ? photos : [],
    count: loaded ? committee.images.length : Number(committee.imageCount) || 0
  };
}
