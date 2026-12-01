import React from 'react';
import {Composition, Still} from 'remotion';
import {CharacterSheet} from './CharacterSheet';
import {Main, TOTAL_FRAMES} from './Main';

export const RemotionRoot: React.FC = () => (
	<>
		<Composition id="EminemLegend" component={Main} durationInFrames={TOTAL_FRAMES} fps={30} width={1080} height={1920} />
		<Still id="CharacterSheet" component={CharacterSheet} width={1080} height={1920} />
	</>
);
