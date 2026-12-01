import React from 'react';
import {Audio, staticFile} from 'remotion';

/**
 * Background music bed. Built by scripts/build_audio.sh from the supplied tracks, aligned to the
 * story sections and sidechain-ducked by the voiceover (music dips automatically while the narrator speaks).
 */
export const Music: React.FC = () => <Audio src={staticFile('audio/music/music_bed.wav')} volume={1} />;
