import "server-only";
import observations from "@/data/wow/forever/observed-rates.json";
import counts from "@/data/wow/forever/item-counts.json";
import {selectedRates,withItemCounts} from "@/lib/wow/gear/dropFrequency";

const book=withItemCounts(observations,counts);
export const foreverDropRates=(...args:Parameters<typeof selectedRates>[1][])=>selectedRates(book,args.flat());
