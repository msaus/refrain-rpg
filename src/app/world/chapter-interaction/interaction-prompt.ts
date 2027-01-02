export interface InteractionPromptNearby {
  readonly elder: boolean;
  readonly rize: boolean;
  readonly king: boolean;
  readonly gran: boolean;
}

export interface InteractionPromptInput {
  readonly nearby: InteractionPromptNearby;
  readonly residentName: string | null;
}

/** Resolves the label shown for the highest-priority nearby interaction target. */
export function resolveInteractionPrompt(input: InteractionPromptInput): string {
  const { nearby, residentName } = input;

  if (nearby.elder) return '村長と話す';
  if (nearby.rize) return 'リゼと話す';
  if (nearby.king) return '王に謁見する';
  if (nearby.gran) return 'グランと話す';
  if (residentName !== null) return `${residentName}と話す`;
  return '調べる';
}
