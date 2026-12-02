import React from 'react';
import {Composition} from 'remotion';
import {Promo, DUR_FRAMES} from './Promo';
import {Proceso, P_FRAMES} from './Proceso';
import {Proceso2, P2_FRAMES} from './Proceso2';
import {Proceso3, P3_FRAMES} from './Proceso3';
import {Anuncio1, ANUNCIO1_FRAMES} from './Anuncio1';
import {Anuncio2, ANUNCIO2_FRAMES} from './Anuncio2';

export const Root: React.FC = () => (
  <>
    <Composition id="Promo" component={Promo} durationInFrames={DUR_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="Proceso" component={Proceso} durationInFrames={P_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="Proceso2" component={Proceso2} durationInFrames={P2_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="Proceso3" component={Proceso3} durationInFrames={P3_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="Anuncio1" component={Anuncio1} durationInFrames={ANUNCIO1_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="Anuncio2" component={Anuncio2} durationInFrames={ANUNCIO2_FRAMES} fps={30} width={1080} height={1920} />
  </>
);
