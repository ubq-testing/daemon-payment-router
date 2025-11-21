export type ChainInfo = {
  chainId: number;
  name: string;
  icon: string;
  currency: {
    address: string;
    name: string;
    symbol: string;
    decimals: number;
    minNativeCurrencyForGas: string;
  };
};

export type TokenInfo = {
  chainId: number;
  address: string;
  name: string;
  symbol: string;
  decimals: number;
  logoURI: string;
  isShortListed: boolean;
  tags: string[];
  trendingRank: number | null;
  marketCap: number | null;
  totalVolume: number | null;
  balance: string;
  balanceInUsd: number;
  isVerified: boolean;
};

export type TokenList = {
  [chainId: number]: TokenInfo[];
};

type Token = {
  chainId: number;
  address: string;
  symbol: string;
  name: string;
  decimals: number;
  icon: string;
  logoURI: string;
  chainAgnosticId?: null | unknown;
};

type RouteFee = {
  token: Token;
  amount: string;
  feeInUsd: number;
  priceInUsd: number;
};

type DexProtocol = {
  name: string;
  icon: string;
  displayName: string;
};

type DexDetails = {
  protocol: DexProtocol;
  minAmountOut: string;
  outputTokenAddress: string;
  inputTokenAddress: string;
  amountOut: string;
  slippage: number;
};

type RouteDetails = {
  name: string;
  logoURI: string;
  routeFee: RouteFee;
  dexDetails: null | DexDetails;
};

type ManualRoute = {
  quoteId: string;
  quoteExpiry: number;
  output: {
    token: {
      chainId: number;
      address: string;
      symbol: string;
      name: string;
      decimals: number;
      logoURI: string;
      icon: string;
    };
    amount: string;
    priceInUsd: number;
    valueInUsd: number;
    minAmountOut: string;
    effectiveReceivedInUsd: number;
  };
  affiliateFee: null | unknown;
  approvalData: null | unknown;
  gasFee: {
    gasToken: Token;
    gasLimit: string;
    gasPrice: string;
    estimatedFee: string;
    feeInUsd: number;
  };
  slippage: number;
  estimatedTime: number;
  routeDetails: RouteDetails;
  refuel: null | unknown;
};

export type QuoteResponse = {
  success: boolean;
  statusCode: number;
  result: {
    originChainId: number;
    destinationChainId: number;
    userAddress: string;
    receiverAddress: string;
    input: {
      token: {
        chainId: number;
        address: string;
        symbol: string;
        name: string;
        decimals: number;
        logoURI: string;
        icon: string;
      };
      amount: string;
      priceInUsd: number;
      valueInUsd: number;
    };
    destinationExec: null | unknown;
    autoRoute: null | unknown;
    manualRoutes: ManualRoute[];
    depositRoute: null | unknown;
  };
  message: null | string;
};

export type QuoteParams = {
  required: {
    /**
     * Sender wallet address
     */
    userAddress: string;
    /**
     * Source Chain Id
     */
    originChainId: number;
    /**
     * Destination Chain Id
     */
    destinationChainId: number;
    /**
     * Address of the input token
     */
    inputToken: string;
    /**
     * Input amount in wei
     */
    inputAmount: string;
    /**
     * Receiver wallet address
     */
    receiverAddress: string;
    /**
     * Output token address
     */
    outputToken: string;
  };
  optional?: {
    /**
     * Swap slippage for manual routes and slippage considered for auto route. Example for 0.5% slippage
     */
    slippage?: string;
    /**
     * Delegate address applied to routes where delegate is an option. By default set to userAddress
     */
    delegateAddress?: string;
    /**
     * Apply refuel to the request. Refuel by default is false
     */
    refuel?: boolean;
    /**
     * Destination payload to execute on the receiver. Destination gas limit needed along with this param if set
     */
    destinationPayload?: string;
    /**
     * Destination gas limit to be used to execute the payload on destination receiver
     */
    destinationGasLimit?: string;
    /**
     * Fee in bps
     */
    feeBps?: string;
    /**
     * Address to collect fee
     */
    feeTakerAddress?: string;
    /**
     * Enable manual routes. By default it is false
     */
    enableManual?: string;
    /**
     * disable swapping for manual routes. By default it is false
     */
    disableSwapping?: string;
    /**
     * disable auto routes. By default it is false
     */
    disableAuto?: string;
    /**
     * Bridges to exclude in manual routes. Only applicable to manual routes
     */
    excludeBridges?: string;
    /**
     * Dexes to include while routing via manual routes. Only applicable to manual
     */
    includeDexes?: string;
    /**
     * Dexes to exclude in manual routes. Only applicable to manual routes
     */
    excludeDexes?: string;
    /**
     * Bridges to include while routing via manual routes. Only applicable to manual
     */
    includeBridges?: string;
    /**
     * exclusive requests can be sent by putting in an identifier address of the transmitter
     */
    exclusiveTransmitter?: string;
    /**
     * use inbox to send request to the inbox. By default it is false. Only applicable to auto routes
     */
    useInbox?: boolean;
  };
};

export type BasicReq = {
  originChainId: number;
  destinationChainId: number;
  deadline: number;
  nonce: string;
  sender: string;
  receiver: string;
  delegate: string;
  bungeeGateway: string;
  switchboardId: number;
  inputToken: string;
  inputAmount: string;
  outputToken: string;
  minOutputAmount: string;
  refuelAmount: string;
};

export type SingleOutputRequestDto = {
  basicReq: BasicReq;
  swapOutputToken: string;
  minSwapOutput: string;
  metadata: string;
  affiliateFees: string;
  minDestGas: string;
  destinationPayload: string;
  exclusiveTransmitter: string;
};

export type SwapRequestDto = {
  basicReq: BasicReq;
  swapOutputToken: string;
  minSwapOutput: string;
  metadata: string;
  affiliateFees: string;
  minDestGas: string;
  destinationPayload: string;
  exclusiveTransmitter: string;
};

export type RequestType = "SINGLE_OUTPUT_REQUEST" | "SWAP_REQUEST";

export type SubmitRequestAutoParams = {
  request: SingleOutputRequestDto | SwapRequestDto;
  userSignature: string;
  requestType: RequestType;
  quoteId: string;
};

export type StatusParams = {
  transactionHash: string;
  fromChainId: number;
  toChainId: number;
};

/**
 * {
  "success": true,
  "statusCode": 200,
  "result": [
    {
      "hash": "0x81d3ab91773de5524ccdfce923c634574593279f000c7c43c0f958ce643cf944",
      "originData": {
        "input": [
          {
            "token": {
              "chainId": 42161,
              "address": "0xaf88d065e77c8cC2239327C5EDb3A432268e5831",
              "name": "USD Coin",
              "symbol": "USDC",
              "decimals": 6,
              "logoURI": "https://assets.coingecko.com/coins/images/6319/large/usdc.png?1696506694",
              "icon": "https://assets.coingecko.com/coins/images/6319/large/usdc.png?1696506694"
            },
            "amount": "10000000",
            "priceInUsd": 1,
            "valueInUsd": 10
          }
        ],
        "originChainId": 59144,
        "txHash": "0xbd7c134d35b6582ddc0a3ae1c8b27db03cd785f4c8e3318eb3566aebcf850784",
        "status": "COMPLETED",
        "userAddress": "0xBbe2c47dD59Ebc27204eB3437605b8c86F054a69",
        "timestamp": 1714550400
      },
      "destinationData": {
        "output": [
          {
            "token": {
              "chainId": 42161,
              "address": "0xaf88d065e77c8cC2239327C5EDb3A432268e5831",
              "name": "USD Coin",
              "symbol": "USDC",
              "decimals": 6,
              "logoURI": "https://assets.coingecko.com/coins/images/6319/large/usdc.png?1696506694",
              "icon": "https://assets.coingecko.com/coins/images/6319/large/usdc.png?1696506694"
            },
            "amount": "9834231",
            "priceInUsd": 1,
            "valueInUsd": 9.834231,
            "minAmountOut": "9834231"
          }
        ],
        "destinationChainId": 42161,
        "txHash": "0xd2aef7a3427406b77d359ef27fa53bab86c544d1121ea2f6b4003599ae4a542e",
        "status": "COMPLETED",
        "receiverAddress": "0x5291dcBd487880F591eA2B2216098ef5B7e18d93",
        "timestamp": 1714550400
      },
      "routeDetails": {
        "name": "bungee-protocol",
        "logoURI": "https://www.socketscan.io/new-bungee-icon.svg"
      },
      "bungeeStatusCode": 0,
      "refund": {
        "chainId": 42161,
        "txHash": "0xbd7c134d35b6582ddc0a3ae1c8b27db03cd785f4c8e3318eb3566aebcf850784"
      }
    }
  ]
}
 */

type StatusToken = {
  chainId: number;
  address: string;
  name: string;
  symbol: string;
  decimals: number;
  logoURI: string;
  icon: string;
};

type StatusInputToken = {
  token: StatusToken;
  amount: string;
  priceInUsd: number;
  valueInUsd: number;
};

type StatusOutputToken = {
  token: StatusToken;
  amount: string;
  priceInUsd: number;
  valueInUsd: number;
  minAmountOut: string;
};

type TransactionStatus = "PENDING" | "COMPLETED" | "FAILED" | "CANCELLED" | "EXPIRED";

type OriginData = {
  input: StatusInputToken[];
  originChainId: number;
  txHash: string;
  status: TransactionStatus;
  userAddress: string;
  timestamp: number;
};

type DestinationData = {
  output: StatusOutputToken[];
  destinationChainId: number;
  txHash: string;
  status: TransactionStatus;
  receiverAddress: string;
  timestamp: number;
};

type StatusRouteDetails = {
  name: string;
  logoURI: string;
};

type Refund = {
  chainId: number;
  txHash: string;
};

type StatusResultItem = {
  hash: string;
  originData: OriginData;
  destinationData: DestinationData;
  routeDetails: StatusRouteDetails;
  bungeeStatusCode: number;
  refund: Refund;
};

export type StatusResponse = {
  success: boolean;
  statusCode: number;
  result: StatusResultItem[];
};

type ResponseToken = {
  chainId: number;
  address: string;
  name: string;
  symbol: string;
  decimals: number;
  logoURI: string;
  icon: string;
  chainAgnosticId: string;
  cgId: string;
};

type InputToken = {
  token: ResponseToken;
  amount: string;
  chainId: number;
  valueInUsd: number;
  priceInUsd: number;
};

type OutputToken = {
  token: ResponseToken;
  minAmountOut: string;
  promisedAmount: string;
  fulfilledAmount: string;
  chainId: number;
  minAmountOutInUsd: number;
  fulfilValueInUsd: number;
  priceInUsd: number;
};

type RequestStatus = "PENDING" | "COMPLETED" | "FAILED" | "CANCELLED";

export type SubmitRequestAutoResponse = {
  success: boolean;
  statusCode: number;
  result: {
    inputTokens: InputToken[];
    outputTokens: OutputToken[];
    orderTimestamp: string;
    status: RequestStatus;
    statusCode: number;
    requestHash: string;
    ogSender: string;
    requestSource: string;
    userSignature: string;
    requestType: RequestType;
    request: SingleOutputRequestDto | SwapRequestDto;
    createdAt: string;
    updatedAt: string;
  };
  message?: string | null;
};
