// The kinds a sketch's nodes and groups may have (FORMAT.md, "Sketches").
// kind -> where its icon comes from, tried in order, and the colours of its box. A source is
//   "<library>: <item>"  an item of an Excalidraw icon library (config.ts ICON_LIBRARIES), by name: drawn shapes;
//   "simple: <slug>"     a brand logo from Simple Icons, in the brand's colour (BRAND below): an image;
//   "lucide: <name>"     a symbol from Lucide, in ink: an image.
// The first source of every kind is checked against the libraries' item names and the pinned icon sets
// (tests/icons.test.js); the others are there for when a library does not load. A kind not here is a plain box.
export interface Kind { icons: string[]; stroke: string; fill: string }
const K = (icons: string[], stroke: string, fill = "#ffffff"): Kind => ({ icons, stroke, fill });
const BASE: Record<string, Kind> = {
  // groups
  cloud: K(["aws: AWS Cloud", "lucide: cloud"], "#232f3e", "#f8f9fa"),
  region: K(["aws: Region", "lucide: map-pin"], "#1971c2", "#f1f8ff"),
  vpc: K(["aws: VPC", "lucide: network"], "#2f9e44", "#ebfbee"),
  subnet: K(["lucide: network"], "#2b8a3e", "#f4fce3"),
  az: K(["lucide: building-2"], "#868e96", "#f8f9fa"),
  eks: K(["aws: EKS", "simple: kubernetes"], "#f08c00", "#fff9db"),
  ecs: K(["aws: ECS", "simple: docker"], "#f08c00", "#fff9db"),
  cluster: K(["logos: Kubernetes", "simple: kubernetes"], "#1c7ed6", "#e7f5ff"),
  namespace: K(["k8s: ns"], "#1c7ed6", "#f1f8ff"),
  msk: K(["aws: Managed Streaming for Apache Kafka", "simple: apachekafka"], "#495057", "#f1f3f5"),
  // messaging
  kafka: K(["simple: apachekafka", "logos: Kafka"], "#343a40"),
  topic: K(["lucide: logs"], "#343a40"),
  queue: K(["lucide: inbox"], "#e8590c"),
  rabbitmq: K(["simple: rabbitmq"], "#e8590c"),
  sqs: K(["aws: SQS", "awsless: SQS"], "#e8590c"),
  sns: K(["aws: SNS", "awsless: SNS"], "#e8590c"),
  eventbridge: K(["aws: EventBridge", "awsless: EventBridge"], "#e8590c"),
  kinesis: K(["aws: Kinesis", "awsless: Kinesis"], "#7048e8"),
  email: K(["lucide: mail"], "#495057"),
  // compute
  service: K(["lucide: box"], "#495057"),
  server: K(["lucide: server"], "#495057"),
  api: K(["lucide: plug"], "#7048e8"),
  function: K(["lucide: square-function"], "#e8590c"),
  spring: K(["simple: spring"], "#2f9e44"),
  nodejs: K(["simple: nodedotjs"], "#2f9e44"),
  python: K(["simple: python"], "#1971c2"),
  java: K(["simple: openjdk"], "#495057"),
  go: K(["simple: go"], "#1c7ed6"),
  graphql: K(["simple: graphql"], "#c2255c"),
  nginx: K(["simple: nginx"], "#2f9e44"),
  docker: K(["simple: docker", "logos: Docker"], "#1c7ed6"),
  pod: K(["k8s: pod"], "#1c7ed6"),
  deploy: K(["k8s: deploy"], "#1c7ed6"),
  "k8s-service": K(["k8s: svc"], "#1c7ed6"),
  ingress: K(["k8s: ing"], "#1c7ed6"),
  "k8s-node": K(["k8s: node"], "#1c7ed6"),
  ec2: K(["aws: EC2", "lucide: server"], "#e8590c"),
  lambda: K(["aws: Lambda", "awsless: Lambda"], "#e8590c"),
  fargate: K(["aws: Fargate"], "#e8590c"),
  github: K(["simple: github"], "#343a40"),
  gitlab: K(["simple: gitlab"], "#e8590c"),
  // data
  db: K(["lucide: database"], "#1971c2"),
  cache: K(["lucide: zap"], "#c92a2a"),
  storage: K(["lucide: hard-drive"], "#2f9e44"),
  file: K(["lucide: file-text"], "#495057"),
  postgres: K(["simple: postgresql"], "#1971c2"),
  mysql: K(["simple: mysql"], "#1971c2"),
  mongodb: K(["simple: mongodb"], "#2f9e44"),
  cassandra: K(["simple: apachecassandra", "data: Cassandra"], "#1971c2"),
  elasticsearch: K(["simple: elasticsearch", "data: Elasticsearch"], "#f08c00"),
  redis: K(["simple: redis"], "#c92a2a"),
  rds: K(["aws: RDS", "awsless: Aurora"], "#1971c2"),
  aurora: K(["aws: Aurora", "awsless: Aurora"], "#1971c2"),
  dynamodb: K(["aws: DynamoDB", "awsless: DynamoDB"], "#1971c2"),
  elasticache: K(["aws: ElastiCache", "simple: redis"], "#c92a2a"),
  s3: K(["aws: S3", "awsless: S3"], "#2f9e44"),
  // network and edge
  lb: K(["lucide: split"], "#7048e8"),
  cdn: K(["lucide: globe"], "#7048e8"),
  internet: K(["lucide: cloud"], "#495057"),
  auth: K(["lucide: key-round"], "#c92a2a"),
  alb: K(["aws: ALB", "aws: ELB"], "#7048e8"),
  apigw: K(["aws: API Gateway", "awsless: APIGateway"], "#7048e8"),
  cloudfront: K(["aws: CloudFront", "awsless: CloudFront"], "#7048e8"),
  route53: K(["aws: Route 53"], "#7048e8"),
  cognito: K(["aws: Cognito", "awsless: Cognito"], "#c92a2a"),
  cloudwatch: K(["aws: CloudWatch", "awsless: CloudWatch"], "#c2255c"),
  iam: K(["aws: IAM"], "#c92a2a"),
  // people and devices
  user: K(["lucide: user"], "#495057"),
  users: K(["lucide: users"], "#495057"),
  client: K(["lucide: monitor-smartphone"], "#495057"),
  browser: K(["lucide: app-window"], "#495057"),
  mobile: K(["lucide: smartphone"], "#495057"),
  laptop: K(["lucide: laptop"], "#495057"),
};
/** Other names for a kind. */
export const KIND_ALIASES: Record<string, string> = {
  aws: "cloud", elb: "alb", k8s: "cluster", kubernetes: "cluster", postgresql: "postgres", database: "db",
  phone: "mobile", person: "user", bucket: "storage", web: "browser",
};
export const KINDS: Record<string, Kind> = { ...BASE, ...Object.fromEntries(Object.entries(KIND_ALIASES).map(([a, k]) => [a, BASE[k]])) };
export const GROUP_DEFAULT = K([], "#868e96", "#f8f9fa");
export const NODE_DEFAULT = K([], "#495057");

/** The brand colours (Simple Icons' own, at the pinned version) of the logos the kinds use; another logo is drawn in ink. */
export const BRAND: Record<string, string> = {
  kubernetes: "326CE5", docker: "6172FF", apachekafka: "231F20", rabbitmq: "FF6600", spring: "6DB33F",
  nodedotjs: "5FA04E", python: "3776AB", openjdk: "000000", go: "00ADD8", graphql: "E10098", nginx: "009639",
  github: "181717", gitlab: "FC6D26", postgresql: "4169E1", mysql: "4479A1", mongodb: "47A248",
  apachecassandra: "1287B1", elasticsearch: "005571", redis: "FF4438",
};
