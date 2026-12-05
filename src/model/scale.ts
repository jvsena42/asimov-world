import { atlas } from './atlas';
import { defaultSegments, makeScale } from './timeline';

/** The chronometer's scale for the bundled data, shared by the slider and the VR time stick. */
export const scale = makeScale(defaultSegments(atlas));
