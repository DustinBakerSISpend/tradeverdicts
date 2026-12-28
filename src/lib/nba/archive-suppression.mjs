// Legacy trade rows retain IDs for provenance and redirects.
export const isActiveNbaTrade = (trade) => trade?.archiveWithdrawn !== true && !(trade?.archiveSuppressed === true && typeof trade.supersededBy === "string" && trade.supersededBy.trim());
