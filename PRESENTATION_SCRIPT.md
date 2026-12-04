# Presentation Script: Clearing the Air

Estimated time: 5 to 7 minutes

Use this as a speaking guide, not something to read word for word. Pause while you interact with the dashboard and use your own natural transitions.

## 0:00 to 0:40 | Opening

Hi everyone. My final project is called *Clearing the Air*. It looks at a simple but important question: when wildfire smoke is visible across California, is that experience shared equally by all communities?

Smoke data, monitor data, and community data do not all mean the same thing. My goal is to show the pattern while being clear about what the data can and cannot support.

The dashboard covers June through October from 2020 to 2024. That gives us 765 study days and 9,109 matched California census tracts.

## 0:40 to 1:30 | Explain the data before the dashboard

[Point to the evidence section.]

This section explains the four kinds of evidence in the project. EPA AQS gives daily PM2.5 readings at reporting monitors. It is a real measurement, but only at the monitor location.

NOAA HMS gives satellite interpreted smoke plumes. Those show possible smoke in the atmosphere, not a direct ground level concentration. I also show monitor coverage, and use CDC and ATSDR Social Vulnerability Index data for community context.

I kept those meanings separate throughout the design. A plume is never presented as a measured PM2.5 value.

## 1:30 to 3:05 | Show the main interactive dashboard

[Open the explorer and select a date that has a visible plume.]

This is the main dashboard. The controls at the top let me move through the study period, select a place, or focus on a vulnerability group.

On the map, the colored shapes are possible smoke plumes from NOAA, and the dark navy dots are EPA monitors. The small tract squares are six real tract centroids for readable interaction. The statewide charts use all 9,109 matched tracts.

The map key also uses more than color alone. Light, medium, and dense smoke use different colors and different line patterns. The yellow solid outline is dense smoke. This helps viewers distinguish categories even in grayscale or with color vision differences.

[Click one tract.] 

When I select a tract, the other views update. The calendar asks when the signal returns. Its purple fill shows the nearest reporting monitor PM2.5 reading, the border shows plume density, and hatching shows limited coverage. It does not claim that the tract itself has that exact PM2.5 value.

After selecting a date, someone can also use arrow keys to move through the study period.

## 3:05 to 4:15 | Answer the community comparison questions

[Scroll to the two community comparison charts.]

The next part answers the community level research questions.

The first chart compares average monitor supported smoke days across four Social Vulnerability Index quartiles. The light to dark blue sequence shows the ordered move from lower to higher vulnerability.

The second chart answers the repeated exposure question. A repeated smoke run means at least two consecutive monitor supported smoke days within a study season.

In the statewide descriptive result, the highest vulnerability quartile averages 116.7 smoke days and 21.4 repeated runs per tract. The lowest quartile averages 97.0 smoke days and 17.6 repeated runs.

That is a pattern to notice, but not a causal claim. These charts help identify where more investigation may be useful.

## 4:15 to 5:15 | Explain linking, uncertainty, and performance

[Click an SVI quartile bar, then point out that the map and summaries update.]

All the views are linked. If I select a vulnerability quartile here, the mapped examples and summaries follow that same selection. If I change the day or choose a tract, the calendar and evidence summary respond as well.

I designed the dashboard so uncertainty stays visible. The evidence panel keeps possible smoke, a measured monitor reading, and monitor distance separate. The chart intervals show tract to tract variation.

For performance, the dashboard uses a prepared analytical extract and statewide summaries instead of redrawing thousands of tract features during every interaction.

## 5:15 to 6:05 | Accessibility and design decisions

One design goal was to make the dashboard understandable for people who are not already familiar with air quality data.

The text explains what each visual answers. Ordered values use sequential color ramps, and categories do not depend only on color because patterns and labels reinforce the meaning. There is also keyboard navigation, reduced motion support, readable contrast, and clear legends.

## 6:05 to 6:40 | Closing

To close, this project is meant to help people ask better questions about wildfire smoke and community vulnerability.

It does not diagnose exposure, make health claims, or say that vulnerability causes smoke. Instead, it shows where possible smoke, monitor evidence, coverage limits, and community context overlap, and it makes the uncertainty visible at the same time.

Thank you. I would be happy to show any of the interactions again or explain the data preparation in more detail.

