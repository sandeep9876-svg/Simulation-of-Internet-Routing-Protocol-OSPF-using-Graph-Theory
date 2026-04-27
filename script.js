let graph = {};

let nodes = new vis.DataSet([]);
let edges = new vis.DataSet([]);
let network;
let animationInterval = null;

const DEFAULT_EDGE_COLOR = "#848484";
const PATH_EDGE_COLOR = "red";
const MST_EDGE_COLOR = "green";
const DEFAULT_EDGE_WIDTH = 2;
const HIGHLIGHT_EDGE_WIDTH = 4;
const DEFAULT_NODE_COLOR = {
    background: "#97C2FC",
    border: "#2B7CE9"
};
const ACTIVE_NODE_COLOR = {
    background: "orange",
    border: "#c2410c"
};

// INITIAL LOAD
window.onload = function () {
    drawGraph();
    generateDefaultGraph(); // 15 nodes on start
};

// DRAW GRAPH
function drawGraph() {
    let container = document.getElementById("network");
    let data = { nodes: nodes, edges: edges };
    network = new vis.Network(container, data, {});
}

function stopAnimation() {
    if (animationInterval) {
        clearInterval(animationInterval);
        animationInterval = null;
    }
}

function resetVisuals() {
    stopAnimation();

    nodes.forEach(node => {
        nodes.update({
            id: node.id,
            color: DEFAULT_NODE_COLOR
        });
    });

    edges.forEach(edge => {
        edges.update({
            id: edge.id,
            color: { color: DEFAULT_EDGE_COLOR },
            width: DEFAULT_EDGE_WIDTH
        });
    });
}

function clearOutput() {
    document.getElementById("output").innerText = "";
    document.getElementById("table").innerHTML = "";
}

function setOutput(lines) {
    document.getElementById("output").innerText = lines.join("\n");
}

function formatExecutionTime(time) {
    return time.toFixed(3);
}

function formatDistance(distance) {
    return distance === Infinity ? "∞" : distance;
}

function addGraphNode(nodeName) {
    graph[nodeName] = {};
    nodes.add({
        id: nodeName,
        label: nodeName,
        color: DEFAULT_NODE_COLOR
    });
}

function hasEdge(from, to) {
    return !!graph[from] &&
        Object.prototype.hasOwnProperty.call(graph[from], to);
}

function connectNodes(from, to, weight) {
    graph[from][to] = weight;
    graph[to][from] = weight;

    edges.add({
        from: from,
        to: to,
        label: weight.toString(),
        color: { color: DEFAULT_EDGE_COLOR },
        width: DEFAULT_EDGE_WIDTH
    });
}

function highlightEdge(from, to, color) {
    edges.forEach(edge => {
        if ((edge.from === from && edge.to === to) ||
            (edge.from === to && edge.to === from)) {
            edges.update({
                id: edge.id,
                color: { color: color },
                width: HIGHLIGHT_EDGE_WIDTH
            });
        }
    });
}

// DEFAULT 15 NODE GRAPH
function generateDefaultGraph() {
    stopAnimation();
    graph = {};
    nodes.clear();
    edges.clear();
    clearOutput();

    let nodeCount = 15;

    for (let i = 1; i <= nodeCount; i++) {
        let nodeName = "N" + i;
        addGraphNode(nodeName);
    }

    let nodeList = Object.keys(graph);
    let edgeCount = 0;
    let attempts = 0;

    while (edgeCount < 25 && attempts < 250) {
        let a = nodeList[Math.floor(Math.random() * nodeList.length)];
        let b = nodeList[Math.floor(Math.random() * nodeList.length)];
        attempts++;

        if (a !== b && !hasEdge(a, b)) {
            let weight = Math.floor(Math.random() * 10) + 1;
            connectNodes(a, b, weight);
            edgeCount++;
        }
    }
}

// ADD NODE
function addNode() {
    let node = document.getElementById("nodeName").value.trim();

    if (!node) {
        alert("Invalid node name");
        return;
    }

    if (!graph[node]) {
        addGraphNode(node);
    }
}

// ADD EDGE
function addEdge() {
    let from = document.getElementById("edgeFrom").value.trim();
    let to = document.getElementById("edgeTo").value.trim();
    let weight = parseInt(document.getElementById("weight").value, 10);

    if (!from || !to || isNaN(weight) || weight <= 0) {
        alert("Invalid input");
        return;
    }

    if (!graph[from] || !graph[to]) {
        alert("Both nodes must exist");
        return;
    }

    if (from === to) {
        alert("Self loops are not allowed");
        return;
    }

    if (hasEdge(from, to)) {
        alert("Duplicate edge is not allowed");
        return;
    }

    connectNodes(from, to, weight);
}

// DIJKSTRA
function dijkstra(start, end) {
    let distances = {};
    let prev = {};
    let visited = {};

    for (let node in graph) {
        distances[node] = Infinity;
        prev[node] = null;
    }

    distances[start] = 0;

    for (let i in graph) {
        let minNode = null;

        for (let node in distances) {
            if (!visited[node] &&
                (minNode === null || distances[node] < distances[minNode])) {
                minNode = node;
            }
        }

        if (minNode === null || distances[minNode] === Infinity) {
            break;
        }

        for (let neighbor in graph[minNode]) {
            let newDist = distances[minNode] + graph[minNode][neighbor];

            if (newDist < distances[neighbor]) {
                distances[neighbor] = newDist;
                prev[neighbor] = minNode;
            }
        }

        visited[minNode] = true;
    }

    if (distances[end] === Infinity) {
        return { distance: Infinity, path: [] };
    }

    let path = [];
    let current = end;

    while (current) {
        path.unshift(current);
        current = prev[current];
    }

    return { distance: distances[end], path: path };
}

// FIND PATH
function findPath() {
    let start = document.getElementById("source").value.trim();
    let end = document.getElementById("destination").value.trim();

    if (!graph[start] || !graph[end]) {
        alert("Invalid nodes");
        return;
    }

    resetVisuals();

    let startTime = performance.now();
    let result = dijkstra(start, end);
    let endTime = performance.now();

    if (result.distance === Infinity) {
        setOutput([
            "Routing packet from " + start + " to " + end + "...",
            "No path exists",
            "Execution Time: " + formatExecutionTime(endTime - startTime) + " ms"
        ]);
        return;
    }

    for (let i = 0; i < result.path.length - 1; i++) {
        highlightEdge(result.path[i], result.path[i + 1], PATH_EDGE_COLOR);
    }

    setOutput([
        "Routing packet from " + start + " to " + end + "...",
        "Path: " + result.path.join(" → "),
        "Hops: " + (result.path.length - 1),
        "Total latency: " + result.distance + " ms",
        "Execution Time: " + formatExecutionTime(endTime - startTime) + " ms"
    ]);
}

// PRIM MST
function primMST() {
    let nodeList = Object.keys(graph);
    let visited = {};
    let mstEdges = [];
    let totalCost = 0;

    if (nodeList.length === 0) {
        return {
            edges: [],
            totalCost: 0,
            connected: true
        };
    }

    visited[nodeList[0]] = true;

    while (Object.keys(visited).length < nodeList.length) {
        let minEdge = null;

        for (let from in visited) {
            for (let to in graph[from]) {
                if (!visited[to]) {
                    let weight = graph[from][to];

                    if (!minEdge || weight < minEdge.weight) {
                        minEdge = {
                            from: from,
                            to: to,
                            weight: weight
                        };
                    }
                }
            }
        }

        if (!minEdge) {
            break;
        }

        visited[minEdge.to] = true;
        mstEdges.push(minEdge);
        totalCost += minEdge.weight;
    }

    return {
        edges: mstEdges,
        totalCost: totalCost,
        connected: Object.keys(visited).length === nodeList.length
    };
}

function showMST() {
    resetVisuals();

    let startTime = performance.now();
    let result = primMST();
    let endTime = performance.now();

    for (let i = 0; i < result.edges.length; i++) {
        highlightEdge(result.edges[i].from, result.edges[i].to, MST_EDGE_COLOR);
    }

    let outputLines = [
        "Generating Minimum Spanning Tree..."
    ];

    if (!result.connected) {
        outputLines.push("Graph is not fully connected");
    }

    outputLines.push("MST Edges:");

    if (result.edges.length === 0) {
        outputLines.push("None");
    } else {
        for (let i = 0; i < result.edges.length; i++) {
            let edge = result.edges[i];
            outputLines.push(edge.from + " - " + edge.to + " (" + edge.weight + ")");
        }
    }

    outputLines.push("Total cost: " + result.totalCost);
    outputLines.push("Execution Time: " + formatExecutionTime(endTime - startTime) + " ms");

    setOutput(outputLines);
}

// STEP-BY-STEP
function dijkstraSteps(start) {
    let distances = {};
    let visited = {};
    let steps = [];

    for (let node in graph) {
        distances[node] = Infinity;
    }

    distances[start] = 0;

    for (let i in graph) {
        let minNode = null;

        for (let node in distances) {
            if (!visited[node] &&
                (minNode === null || distances[node] < distances[minNode])) {
                minNode = node;
            }
        }

        if (minNode === null || distances[minNode] === Infinity) {
            break;
        }

        steps.push({ current: minNode, distances: { ...distances } });

        for (let neighbor in graph[minNode]) {
            let newDist = distances[minNode] + graph[minNode][neighbor];
            if (newDist < distances[neighbor]) {
                distances[neighbor] = newDist;
            }
        }

        visited[minNode] = true;
    }

    return steps;
}

// ANIMATION
function animateSteps(start) {
    start = start.trim();

    if (!graph[start]) {
        alert("Invalid source node");
        return;
    }

    resetVisuals();

    let steps = dijkstraSteps(start);
    let i = 0;
    let previousNode = null;

    animationInterval = setInterval(() => {
        if (i >= steps.length) {
            stopAnimation();
            return;
        }

        let step = steps[i];

        if (previousNode) {
            nodes.update({
                id: previousNode,
                color: DEFAULT_NODE_COLOR
            });
        }

        nodes.update({
            id: step.current,
            color: ACTIVE_NODE_COLOR
        });

        showTable(step.distances);
        previousNode = step.current;

        i++;
    }, 1000);
}

// TABLE
function showTable(distances) {
    let table = document.getElementById("table");
    table.innerHTML = "<tr><th>Node</th><th>Distance</th></tr>";

    for (let node in distances) {
        table.innerHTML += `<tr>
            <td>${node}</td>
            <td>${formatDistance(distances[node])}</td>
        </tr>`;
    }
}

// 50 NODE GRAPH
function generateLargeGraph() {
    stopAnimation();
    graph = {};
    nodes.clear();
    edges.clear();
    clearOutput();

    let nodeCount = 50;

    for (let i = 1; i <= nodeCount; i++) {
        let nodeName = "N" + i;
        addGraphNode(nodeName);
    }

    let nodeList = Object.keys(graph);
    let edgeCount = 0;
    let attempts = 0;

    while (edgeCount < 120 && attempts < 1200) {
        let a = nodeList[Math.floor(Math.random() * nodeList.length)];
        let b = nodeList[Math.floor(Math.random() * nodeList.length)];
        attempts++;

        if (a !== b && !hasEdge(a, b)) {
            let weight = Math.floor(Math.random() * 10) + 1;
            connectNodes(a, b, weight);
            edgeCount++;
        }
    }
}

// RESET
function resetGraph() {
    generateDefaultGraph();
    resetVisuals();
    clearOutput();
}