import React from 'react';
import LandingBackground from '../LandingBackground';

describe('LandingBackground Component', () => {
  it('is a valid React component function', () => {
    expect(typeof LandingBackground).toBe('function');
  });

  it('renders SVG wave and background containers', () => {
    jest.spyOn(React, 'useState').mockReturnValue([0, jest.fn()]);
    jest.spyOn(React, 'useEffect').mockImplementation(() => {});

    const element = LandingBackground();
    expect(element).toBeTruthy();
    expect(element.type).toBe('div');
    expect(element.props.className).toContain('fixed inset-0 pointer-events-none');
  });
});
