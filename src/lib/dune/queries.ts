// The two queries the site runs on Dune (src/lib/dune/figures.ts). Both return one row. Tried against Dune on Dec 10, 2026: $44.05B volume,
// $72.65M fees, $134.6M confidential TVL, 41.46M swaps, 252 assets, NEAR $2.68 (CoinGecko said the same). Chains, Dec 11: 37.
//
// The Intents tables are the NEAR team's uploads on Dune (team "near"), refreshed daily ~03:00 UTC. Their columns are text, hence the casts.
// Figures are taken through the last day the metrics table holds (`as_of`); the fees table can run a day ahead, so it is cut at that day too.
//   volume, swaps   sum over all days (all-time)            fees   sum of the fees table (all-time)
//   tvl             confidential TVL on the last day         assets   distinct (blockchain, symbol) seen in the last 30 days
//   chains          blockchains with any volume, all-time: the table also lists chains with no volume yet (abs, hypercore on Dec 11),
//                   which the volume figure doesn't count, so neither does this (39 listed, 37 traded)
//   *_1d, *_30d     the same a day and 30 days earlier, for the 24h / 30d changes
export const DAILY_SQL = `
with m as (
  select cast(date_at as date) d, sum(try_cast(volume_amount_usd as double)) v, sum(try_cast(swaps_amount as double)) s,
         sum(case when source_type = 'confidential' then try_cast(tvl_usd as double) end) tvl
  from dune.near.dataset_near_intents_metrics group by 1
), f as (
  select cast(date_at as date) d, sum(try_cast(fee as double)) fee from dune.near.dataset_near_intents_fees group by 1
), a as (select max(d) d from m),
c as (
  select m.d, sum(m.v) over (order by m.d) cv, sum(m.s) over (order by m.d) cs, m.tvl, sum(coalesce(f.fee, 0)) over (order by m.d) cf
  from m left join f on f.d = m.d
), recent as (
  select count(distinct (blockchain, symbol)) assets
  from dune.near.dataset_near_intents_metrics, a where cast(date_at as date) > a.d - interval '30' day
), traded as (
  select count(*) chains from (
    select blockchain from dune.near.dataset_near_intents_metrics, a where cast(date_at as date) <= a.d
    group by 1 having sum(try_cast(volume_amount_usd as double)) > 0
  ) t
)
select cast(a.d as varchar) as as_of,
  c0.cv as volume, c1.cv as volume_1d, c30.cv as volume_30d,
  c0.cf as fees, c1.cf as fees_1d, c30.cf as fees_30d,
  c0.tvl as tvl, c1.tvl as tvl_1d, c30.tvl as tvl_30d,
  c0.cs as swaps, traded.chains, recent.assets
from a
join c c0 on c0.d = a.d
left join c c1 on c1.d = a.d - interval '1' day
left join c c30 on c30.d = a.d - interval '30' day
cross join recent
cross join traded
`;

/** NEAR's price (the Ethereum-mapped token's, as prices.usd_latest has it), and its price a day and 30 days before that minute */
export const PRICE_SQL = `
with l as (select avg(price) p, max(minute) t from prices.usd_latest where symbol = 'NEAR' and blockchain = 'ethereum'),
h as (select minute, price from prices.usd where symbol = 'NEAR' and blockchain = 'ethereum' and minute > now() - interval '31' day)
select l.p as price, cast(l.t as varchar) as at,
  max_by(case when h.minute <= l.t - interval '1' day then h.price end, case when h.minute <= l.t - interval '1' day then h.minute end) as price_1d,
  max_by(case when h.minute <= l.t - interval '30' day then h.price end, case when h.minute <= l.t - interval '30' day then h.minute end) as price_30d
from l cross join h group by l.p, l.t
`;
