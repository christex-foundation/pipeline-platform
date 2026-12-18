import { z } from 'zod';
import { RoadmapStageEnum } from './roadmaps';

/** ISO 3166-1 alpha-2 codes (249). Names come from Intl.DisplayNames in the reader's language. */
export const COUNTRY_CODES =
  'AD AE AF AG AI AL AM AO AQ AR AS AT AU AW AX AZ BA BB BD BE BF BG BH BI BJ BL BM BN BO BQ BR BS BT BV BW BY BZ CA CC CD CF CG CH CI CK CL CM CN CO CR CU CV CW CX CY CZ DE DJ DK DM DO DZ EC EE EG EH ER ES ET FI FJ FK FM FO FR GA GB GD GE GF GG GH GI GL GM GN GP GQ GR GS GT GU GW GY HK HM HN HR HT HU ID IE IL IM IN IO IQ IR IS IT JE JM JO JP KE KG KH KI KM KN KP KR KW KY KZ LA LB LC LI LK LR LS LT LU LV LY MA MC MD ME MF MG MH MK ML MM MN MO MP MQ MR MS MT MU MV MW MX MY MZ NA NC NE NF NG NI NL NO NP NR NU NZ OM PA PE PF PG PH PK PL PM PN PR PS PT PW PY QA RE RO RS RU RW SA SB SC SD SE SG SH SI SJ SK SL SM SN SO SR SS ST SV SX SY SZ TC TD TF TG TH TJ TK TL TM TN TO TR TT TV TW TZ UA UG UM US UY UZ VA VC VE VG VI VN VU WF WS YE YT ZA ZM ZW'.split(
    ' ',
  );
const Country = z.string().refine((c) => COUNTRY_CODES.includes(c));

export const COMPANY_SECTORS = [
  'AGRICULTURE',
  'COMMERCE',
  'EDUCATION',
  'ENERGY',
  'FINANCE',
  'GOVERNMENT',
  'HEALTH',
  'LOGISTICS',
  'MEDIA',
  'SOFTWARE',
  'OTHER',
] as const;
export const COMPANY_REGISTRATIONS = [
  'NOT_REGISTERED',
  'SOLE_PROPRIETOR',
  'PARTNERSHIP',
  'PRIVATE_COMPANY',
  'PUBLIC_COMPANY',
  'NONPROFIT',
  'COOPERATIVE',
  'OTHER',
] as const;
export const COMPANY_PATHS = ['INVESTORS', 'GRANTS', 'SALES'] as const;

/** Every answer is optional and can be cleared with null; a missing field is left as it was. */
export const CompanyProfileBody = z.object({
  stage: RoadmapStageEnum.nullable().optional(),
  country: Country.nullable().optional(),
  expansionCountries: z.array(Country).max(20).optional(),
  sector: z.enum(COMPANY_SECTORS).nullable().optional(),
  registration: z.enum(COMPANY_REGISTRATIONS).nullable().optional(),
  path: z.enum(COMPANY_PATHS).nullable().optional(),
});
