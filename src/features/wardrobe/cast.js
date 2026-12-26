// The same character may occupy both slots with independent costumes. Compare
// the profile captured at entrance (not the edited stage look) with the latest
// saved copy, so applying one slot cannot silently undo a save in the other.
// Both profiles are canonical snapshots produced by validateCharacter.
export function updatedProfile(entrance, local) {
  const saved = local.find((profile) => profile.id === entrance.id);
  if (saved && JSON.stringify(saved) !== JSON.stringify(entrance)) return saved;
}
