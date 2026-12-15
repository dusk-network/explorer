type Stats = {
  activeProvisioners?: number;
  activeStake?: bigint | number;
  lastBlock: number;
  /** When the last block was made, by its own time. */
  lastBlockDate?: Date;
  waitingProvisioners?: number;
  waitingStake?: bigint | number;
  txCount?: {
    public: number;
    shielded: number;
    total: number;
  };
};
