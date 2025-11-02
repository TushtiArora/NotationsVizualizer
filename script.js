document.addEventListener('DOMContentLoaded', () => {
    // DOM Elements
    const canvas = document.getElementById('plotCanvas');
    const ctx = canvas.getContext('2d');
    const functionInput = document.getElementById('functionInput');
    const addFunctionBtn = document.getElementById('addFunctionBtn');
    const nRangeSlider = document.getElementById('nRange');
    const nRangeValueSpan = document.getElementById('nRangeValue');
    const functionListDiv = document.getElementById('functionList');
    const compareBtn = document.getElementById('compareBtn');
    const resetBtn = document.getElementById('resetBtn');
    const exportBtn = document.getElementById('exportBtn');
    const tooltip = document.getElementById('tooltip');


    // State
    let functions = [];
    let maxN = parseInt(nRangeSlider.value);
    const colors = ['#ff6384', '#36a2eb', '#ffce56', '#4bc0c0', '#9966ff', '#ff9f40', '#c9cbcf'];
    let colorIndex = 0;

    // --- Core Functions ---

    /**
     * Safely parses and evaluates a mathematical expression string.
     * Uses the Function constructor to avoid the dangers of eval().
     * @param {string} expr - The mathematical expression (e.g., "n * Math.log(n)").
     * @returns {Function|null} A function that takes 'n' as an argument, or null if invalid.
     */
    function parseFunction(expr) {
        try {
            // Replace 'n' with a safe variable name, and common math functions
            const safeExpr = expr.replace(/\bn\b/g, 'n');
            return new Function('n', `with(Math) { return ${safeExpr} }`);
        } catch (e) {
            console.error("Invalid function expression:", e);
            alert("Invalid function expression. Please use 'n' as the variable.");
            return null;
        }
    }

    /**
     * Adds a new function to the list to be plotted.
     * @param {string} expr - The mathematical expression string.
     */
    canvas.addEventListener('mousemove', (e) => {
        
        if (functions.length === 0) return;

        const rect = canvas.getBoundingClientRect();
        const mouseX = e.clientX - rect.left;
        
        const padding = 50;
        const plotWidth = canvas.clientWidth - 1.5 * padding;

        const n = Math.round(((mouseX - padding) / plotWidth) * maxN);

        if (n > 0 && n <= maxN) {

            tooltip.style.display = 'block';
            
            tooltip.style.left = `${mouseX + 15}px`;
            tooltip.style.top = `${e.clientY - rect.top + 15}px`;

            
            let tooltipContent = `<strong>n = ${n}</strong>\n\n`;

            functions.forEach(f => {
                if (f.visible) {
                    try {
                        const y = f.func(n);
                        // Use toExponential for large numbers to keep it clean
                        const formattedY = y.toExponential(2);
                        tooltipContent += `<span style="color:${f.color};">■</span> ${f.expr}: ${formattedY}\n`;
                    } catch (err) {
                        // Handle cases where the function might be undefined (e.g., log(0))
                        tooltipContent += `<span style="color:${f.color};">■</span> ${f.expr}: undefined\n`;
                    }
                }
            });

            // Set the tooltip's content
            tooltip.innerHTML = tooltipContent;
        } else {
            // If the cursor is outside the plot area, hide the tooltip
            tooltip.style.display = 'none';
        }
    });

    /**
     * Hides the tooltip when the mouse leaves the canvas area.
     */
    canvas.addEventListener('mouseleave', () => {
        tooltip.style.display = 'none';
    });
    function addFunction(expr) {
        if (functions.length >= colors.length) {
            alert("Maximum number of functions reached.");
            return;
        }
        const func = parseFunction(expr);
        if (func) {
            functions.push({
                expr: expr,
                func: func,
                color: colors[colorIndex % colors.length],
                visible: true,
            });
            colorIndex++;
            updateUI();
        }
    }

    /**
     * Removes a function from the list by its index.
     * @param {number} index - The index of the function to remove.
     */
    function removeFunction(index) {
        functions.splice(index, 1);
        updateUI();
    }
    
    /**
     * Clears all functions and resets the state.
     */
    function resetPlot() {
        functions = [];
        colorIndex = 0;
        updateUI();
    }

    // --- Drawing Functions ---

    /**
     * Main function to draw the entire graph, including axes and all functions.
     */
    function drawGraph() {
        // Resize canvas to fit its container, crucial for sharp rendering
        const dpr = window.devicePixelRatio || 1;
        const rect = canvas.getBoundingClientRect();
        canvas.width = rect.width * dpr;
        canvas.height = rect.height * dpr;
        ctx.scale(dpr, dpr);

        ctx.clearRect(0, 0, canvas.width, canvas.height);

        if (functions.length === 0) return;

        // Calculate data points and find max Y value for scaling
        const data = functions.map(f => {
            const points = [];
            if (!f.visible) return points;
            for (let n = 1; n <= maxN; n++) {
                try {
                    const y = f.func(n);
                    if (isFinite(y) && y >= 0) {
                        points.push({ x: n, y: y });
                    }
                } catch (e) { /* Ignore errors for this point */ }
            }
            return points;
        });

        const maxY = Math.max(10, ...data.flat().map(p => p.y));

        // Draw axes
        drawAxes(maxY);

        // Plot each function
        functions.forEach((f, i) => {
            if (f.visible) {
                plotFunction(data[i], f.color, maxY);
            }
        });
    }
    
    /**
     * Draws the X and Y axes with labels.
     * @param {number} maxY - The maximum Y value for scaling the Y axis.
     */
    function drawAxes(maxY) {
        const padding = 50;
        const width = canvas.clientWidth;
        const height = canvas.clientHeight;

        ctx.strokeStyle = '#aaa';
        ctx.fillStyle = '#aaa';
        ctx.font = '12px Roboto';

        // Y Axis
        ctx.beginPath();
        ctx.moveTo(padding, padding / 2);
        ctx.lineTo(padding, height - padding);
        ctx.stroke();
        
        // X Axis
        ctx.beginPath();
        ctx.moveTo(padding, height - padding);
        ctx.lineTo(width - padding / 2, height - padding);
        ctx.stroke();

        // Y Axis Labels
        for (let i = 0; i <= 5; i++) {
            const y = (i / 5) * maxY;
            const yPos = height - padding - (i / 5) * (height - 1.5 * padding);
            ctx.fillText(y.toExponential(1), 5, yPos + 4);
        }
        
        // X Axis Labels
        for (let i = 0; i <= 5; i++) {
            const x = (i / 5) * maxN;
            const xPos = padding + (i / 5) * (width - 1.5 * padding);
            ctx.fillText(Math.round(x), xPos - 10, height - padding + 20);
        }

        ctx.fillText("Growth", padding - 40, padding/2 - 5);
        ctx.fillText("n", width-padding/2, height-padding+25);
    }


    /**
     * Plots a single function's data points on the canvas.
     * @param {Array} points - Array of {x, y} points.
     * @param {string} color - The color to draw the line.
     * @param {number} maxY - The maximum Y value for scaling.
     */
    function plotFunction(points, color, maxY) {
        if (points.length < 2) return;

        const padding = 50;
        const width = canvas.clientWidth;
        const height = canvas.clientHeight;
        const plotWidth = width - 1.5 * padding;
        const plotHeight = height - 1.5 * padding;
        
        ctx.strokeStyle = color;
        ctx.lineWidth = 2.5;
        ctx.beginPath();

        points.forEach((point, i) => {
            const x = padding + (point.x / maxN) * plotWidth;
            const y = height - padding - (point.y / maxY) * plotHeight;
            if (i === 0) {
                ctx.moveTo(x, y);
            } else {
                ctx.lineTo(x, y);
            }
        });
        ctx.stroke();
    }
    
    // --- UI Update Functions ---

    /**
     * Updates the entire UI, including the function list and redrawing the graph.
     */
    function updateUI() {
        updateFunctionList();
        drawGraph();
    }

    /**
     * Updates the dynamic list of functions (the legend).
     */
    function updateFunctionList() {
        functionListDiv.innerHTML = '';
        functions.forEach((f, index) => {
            const item = document.createElement('div');
            item.className = 'function-item';
            item.innerHTML = `
                <div class="function-info">
                    <div class="color-swatch" style="background-color: ${f.color};"></div>
                    <span>${f.expr}</span>
                </div>
                <button class="remove-btn" data-index="${index}">&times;</button>
            `;
            functionListDiv.appendChild(item);
        });
    }

    // --- Event Listeners ---

    addFunctionBtn.addEventListener('click', () => {
        const expr = functionInput.value.trim();
        if (expr) {
            addFunction(expr);
            functionInput.value = '';
        }
    });

    functionInput.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') {
            addFunctionBtn.click();
        }
    });

    nRangeSlider.addEventListener('input', () => {
        maxN = parseInt(nRangeSlider.value);
        nRangeValueSpan.textContent = maxN;
        drawGraph();
    });

    functionListDiv.addEventListener('click', (e) => {
        if (e.target.classList.contains('remove-btn')) {
            const index = parseInt(e.target.dataset.index);
            removeFunction(index);
        }
    });

    compareBtn.addEventListener('click', () => {
        resetPlot();
        const commonFunctions = ['n', 'n * log(n)', 'n**2', '2**n', 'log(n)'];
        commonFunctions.forEach(addFunction);
    });

    resetBtn.addEventListener('click', resetPlot);

    exportBtn.addEventListener('click', () => {
        const link = document.createElement('a');
        link.download = 'growth_plot.png';
        link.href = canvas.toDataURL('image/png');
        link.click();
    });

    canvas.addEventListener('mousemove', (e) => {
        if (functions.length === 0) return;
        const rect = canvas.getBoundingClientRect();
        const mouseX = e.clientX - rect.left;
        
        const padding = 50;
        const plotWidth = canvas.clientWidth - 1.5 * padding;

        const n = Math.round(((mouseX - padding) / plotWidth) * maxN);

        if (n > 0 && n <= maxN) {
            tooltip.style.display = 'block';
            tooltip.style.left = `${e.clientX - rect.left + 15}px`;
            tooltip.style.top = `${e.clientY - rect.top + 15}px`;

            let tooltipContent = `n = ${n}\n\n`;
            functions.forEach(f => {
                if (f.visible) {
                    const y = f.func(n);
                    tooltipContent += `<span style="color:${f.color};">■</span> ${f.expr}: ${y.toExponential(2)}\n`;
                }
            });
            tooltip.innerHTML = tooltipContent;
        } else {
            tooltip.style.display = 'none';
        }
    });

    canvas.addEventListener('mouseleave', () => {
        tooltip.style.display = 'none';
    });

    // Resize observer to redraw graph when window size changes
    new ResizeObserver(drawGraph).observe(canvas.parentElement);
    
    // Initial Load
    compareBtn.click();
});