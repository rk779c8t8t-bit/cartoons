import {ShotFn} from './common';
import {IntroShots} from './Intro';
import {ChildhoodShots} from './Childhood';
import {EarlyCareerShots} from './EarlyCareer';
import {SlimShadyShots} from './SlimShady';
import {GoldenEraShots} from './GoldenEra';
import {ComebackShots} from './Comeback';
import {ModernEraShots} from './ModernEra';
import {FinaleShots} from './Finale';

/** shot id (see data/SceneConfig.ts) → component */
export const SHOT_COMPONENTS: Record<string, ShotFn> = {
  ...IntroShots, ...ChildhoodShots, ...EarlyCareerShots, ...SlimShadyShots,
  ...GoldenEraShots, ...ComebackShots, ...ModernEraShots, ...FinaleShots,
};
