import "server-only";
import observations from "@/data/wow/forever/observed-rates.json";
import {selectedRates} from "@/lib/wow/gear/dropFrequency";

export const foreverDropRates=(...args:Parameters<typeof selectedRates>[1][])=>selectedRates(observations,args.flat());
