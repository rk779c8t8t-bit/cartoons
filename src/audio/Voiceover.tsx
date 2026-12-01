import React from 'react';
import {Audio, staticFile} from 'remotion';

/** The user's original narration — played untouched: volume 1, speed 1, never trimmed. */
export const Voiceover: React.FC = () => <Audio src={staticFile('audio/voiceover.mp3')} volume={1} />;
