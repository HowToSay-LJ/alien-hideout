import {buildLandscape} from './landscapes.js';
import {buildPerimeter} from './perimeter.js';
export function buildFrontiers(index,g,targets,k){
 if(index<3)buildPerimeter(index,g,targets,k);
 else buildLandscape(index,g,targets,k);
}
