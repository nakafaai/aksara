import {
  igcseBiotechnologyUnit,
  igcseEnvironmentUnit,
  igcseHumanInfluenceUnit,
} from "#corpus/curriculum/cambridge-international/igcse/units/biology/ecology";
import {
  igcseInheritanceUnit,
  igcseReproductionUnit,
  igcseVariationUnit,
} from "#corpus/curriculum/cambridge-international/igcse/units/biology/genetics";
import {
  igcseCirculationUnit,
  igcseCoordinationUnit,
  igcseDiseaseUnit,
  igcseGasExchangeUnit,
  igcseNutritionUnit,
} from "#corpus/curriculum/cambridge-international/igcse/units/biology/human";
import {
  igcseCellTransportUnit,
  igcseClassificationUnit,
  igcseMoleculesUnit,
  igcseOrganisationUnit,
} from "#corpus/curriculum/cambridge-international/igcse/units/biology/organism";
import {
  igcsePlantNutritionUnit,
  igcsePlantTransportUnit,
  igcseRespirationUnit,
} from "#corpus/curriculum/cambridge-international/igcse/units/biology/plants";

/** The units of Cambridge IGCSE Biology 0610, one per official topic a lesson teaches, in syllabus order. */
export const igcseBiologyUnitNodes = [
  igcseClassificationUnit,
  igcseOrganisationUnit,
  igcseCellTransportUnit,
  igcseMoleculesUnit,
  igcsePlantNutritionUnit,
  igcseNutritionUnit,
  igcsePlantTransportUnit,
  igcseCirculationUnit,
  igcseDiseaseUnit,
  igcseGasExchangeUnit,
  igcseRespirationUnit,
  igcseCoordinationUnit,
  igcseReproductionUnit,
  igcseInheritanceUnit,
  igcseVariationUnit,
  igcseEnvironmentUnit,
  igcseHumanInfluenceUnit,
  igcseBiotechnologyUnit,
];
