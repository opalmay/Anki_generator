export type CardType = 'basic' | 'cloze';

export interface BaseCard {
  id: string;
  type: CardType;
  tags: string[];
}

export interface BasicCard extends BaseCard {
  type: 'basic';
  front: string;
  back: string;
}

export interface ClozeCard extends BaseCard {
  type: 'cloze';
  text: string;
  extra: string;
}

export type Card = BasicCard | ClozeCard;

/** A card as parsed from model output, before an id is assigned. */
export type ParsedCard = Omit<BasicCard, 'id'> | Omit<ClozeCard, 'id'>;

export interface Settings {
  apiKey: string;
  model: string;
}
